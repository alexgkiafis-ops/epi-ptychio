/* The pigeon as the places of the game know it (docs/engine.md, «Το περιστέρι»). One object for the whole game, while the motor
   under it is a new one in every place: speed, freezing and the move that is on end when you leave. What it carries stays.
   Every promise below is kept, whatever happens. When the player leaves the place, a flight and a move end with false, and what
   was being thrown lands at once. Whatever follows the `await` runs then too: look at the answer before you change the world.

   createHero({ motor: () => the motor of the moment, avatar }) → {
     x  y  z  yaw  grounded        where it is. yaw can be set
     speed                         1 as usual. Slower, the strides get shorter with it, so the feet never skate
     place(x, z, yaw, y)           there at once. y: its feet, for a floor that is not the ground
     face(x, z)                    turns to look at a point, e.g. before it pecks a button
     fly({ x, y, z }, secs, { arc, pose }) → Promise
                                   through the air to that point, through anything, .6 s if you do not say. arc: metres it rises above
                                   the straight line (0 for a fall). pose: 'fly' beats its wings, 'drift' hangs as if in a dream,
                                   'duck' (with arc: 0) runs along the ground, flat, under something low.
                                   The promise is kept when it is there: true, or false if place(), push(), another flight or
                                   leaving the place came first
     jumps                         false: the jump key makes no jump here, but on.jump of the place still hears it. true in every new place
     bag(yes)                      its bag, on its back or not. Once it has one it keeps it everywhere (src/content/bag.js hands it over)
     push(vx, vy, vz)              thrown or shoved, metres a second. For a moment the legs can do little about it
     carry(object3D | null, { weight, hold, sink, back, arms, from }) → what it carried before, taken out of the scene
                                   The thing stands on the head on the middle of its underside. weight 0 to 1 is guessed from
                                   its size: the neck gives, and from .3 both wings go up to hold it (hold). sink: metres the head
                                   goes up into it. It stays up there through everything: take it off before a knock if it should fall.
                                   From then on the thing moves, also when it was built as a batch, which stands still unless told
                                   arms: a board between its wings. from: lift from a flat pile at { y, z } above its feet and
                                   ahead, in pigeon units. Advance from.pose from 0 to 8, then it carries as usual
     carrying                      what it has now, or null
     throw(to) → Promise           what it carries flies to `to` ({ x, y, z }, or 3.6 m ahead), stays in the scene, and the promise
                                   gives it back when it has landed. With empty wings and head it only goes through the move, and
                                   the promise gives null. stick: a board turns once and sticks where it lands.
                                   Thrown is thrown, from the moment you ask: carrying is null at once, though the thing leaves the
                                   bird three poses later, and it gets there whatever cuts the move short (another move, carry(),
                                   the door). A second throw() meanwhile gets null at once and changes nothing. So a place that looks
                                   at carrying first, or at what it was given back, counts one throw however often the player presses
     act(name, secs) → Promise     peck    .4 s. The promise is kept the moment the beak hits, .8 m ahead. secs: keeps pecking
                                   throw   the same as throw()
                                   cheer   a star jump, .75 s. secs: keeps jumping
                                   blow    on a bench, whistle and go on sitting. The place hears on.blow at the beak
                                   sad     hangs its head for secs (1.1), then straightens
                                   sit     down on the floor for secs. Without secs: until the player has had enough
                                   hurt    knocked off its feet: flies back (or where push() sends it), lands sitting, sees stars
                                           for secs (.3) and gets up. About 1.3 s in all
                                   null, 'idle'   lets the one that is on come to its end
                                   peck and throw leave the legs alone, so they work at a run. The others take the whole body, and
                                   the player waits. sad and sit without secs end early if the player lets go of the stick and pushes
                                   it again, or jumps. A new move cuts the old one short, and so does leaving the place. The promise
                                   is kept when the move is over: true if it was whole
     doing                         the name of the move that is on, or null
     freeze(true | 'calm' | false) true: a statue, cold and on its toes, that strains when the player pushes. 'calm': it only stays
                                   put, for a talk or a panel. Either way the camera still turns.   frozen: as it was set
   }
   Sounds are asked for by what happens, through the motor's events: carry drop peck throw cheer knock (and land, flap, strain). */
import { act, face, fly, freeze, push, put } from '../player/motor.js';

export function createHero({ motor, avatar }) {
  /* Whatever it promises, the motor of the moment has to keep. The avatar is told which one that is, and ends it when the place changes. */
  const now = () => { const m = motor(); avatar.follow(m); return m; };
  /* The throw that is on, from the call until the thing leaves the head: going(false) lets go of it now. */
  let going = null;
  const h = {
    get x() { return motor().body.x; },
    get y() { return motor().body.y; },
    get z() { return motor().body.z; },
    get yaw() { return motor().yaw; },
    set yaw(v) { const m = motor(); m.yaw = v; m.facing = null; },
    get grounded() { return motor().body.grounded; },
    get speed() { return motor().rate; },
    set speed(v) { motor().rate = Math.max(0, +v || 0); },
    get carrying() { return going ? null : avatar.carrying; },
    get doing() { return motor().doing?.name ?? null; },
    get frozen() { return motor().frozen; },

    place(x, z, yaw, y) { put(motor(), x, z, yaw, y); },
    face(x, z) { face(motor(), x, z); },
    get jumps() { return motor().jumps; },
    set jumps(v) { motor().jumps = v !== false; },
    fly: (to, secs, o) => new Promise(done => fly(now(), to, secs, { ...o, done })),
    bag(yes = true) { avatar.bag(!!yes); },
    push(vx = 0, vy = 0, vz = 0) { push(motor(), vx, vy, vz); },
    freeze(on = true) { freeze(motor(), on); },

    carry(object, o) {
      going?.(false);
      const m = motor(), old = avatar.carry(object ?? null, o);
      if (object) m.events.push({ type: 'carry', weight: avatar.load.weight });
      else if (old) m.events.push({ type: 'drop', x: m.body.x, z: m.body.z });
      return old;
    },
    throw(to) {
      const m = now();
      if (going) return Promise.resolve(null);
      /* With nothing on its head it goes through the move all the same. */
      if (!avatar.carrying) return new Promise(done => act(m, 'throw', { end: () => done(null) }));
      return new Promise(done => {
        /* On the fourth pose, or sooner if something else takes the body first: either way it flies, and only once.
           The motor tells of a throw that came to its moment. One that did not (whole === false) is told of here. */
        const go = whole => {
          if (going !== go) return;
          going = null;
          if (whole === false) m.events.push({ type: 'throw', x: m.body.x, z: m.body.z });
          avatar.launch(m, to, done);
        };
        going = go;
        act(m, 'throw', { hit: go, end: go });
      });
    },
    act(name, secs) {
      const m = now();
      if (!name || name === 'idle') { act(m, null); return Promise.resolve(false); }
      if (name === 'throw') return h.throw();
      /* Before show() in this very frame: awaiting the promise first would put him on his feet for a pose. */
      if (name === 'blow') return new Promise(done => act(m, name, { end(whole) { if (whole) act(m, 'sat', { secs: Infinity }); done(whole); } }));
      return new Promise(done => act(m, name, { secs, hit: name === 'peck' ? () => done(true) : undefined, end: done }));
    }
  };
  return h;
}

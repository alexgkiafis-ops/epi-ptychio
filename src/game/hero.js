/* The pigeon as the places of the game know it (docs/engine.md, «Το περιστέρι»). One object for the whole game, while the motor
   under it is a new one in every place: speed, freezing and the move that is on end when you leave. What it carries stays.

   createHero({ motor: () => the motor of the moment, avatar }) → {
     x  y  z  yaw  grounded        where it is. yaw can be set
     speed                         1 as usual. Slower, the strides get shorter with it, so the feet never skate
     place(x, z, yaw, y)           there at once. y: its feet, for a floor that is not the ground
     face(x, z)                    turns to look at a point, e.g. before it pecks a button
     push(vx, vy, vz)              thrown or shoved, metres a second. For a moment the legs can do little about it
     carry(object3D | null, { weight, hold, sink }) → what it carried before, taken out of the scene
                                   The thing stands on the head on the middle of its underside. weight 0 to 1 is guessed from
                                   its size: the neck gives, and from .3 both wings go up to hold it (hold). sink: metres the head
                                   goes up into it. It stays up there through everything: take it off before a knock if it should fall
     carrying                      what is up there now, or null
     throw(to) → Promise           what it carries flies to `to` ({ x, y, z }, or 3.6 m ahead), stays in the scene, and the promise
                                   gives it back when it has landed. null: there was nothing to throw
     act(name, secs) → Promise     peck    .4 s. The promise is kept the moment the beak hits, .8 m ahead. secs: keeps pecking
                                   throw   the same as throw()
                                   cheer   a star jump, .75 s. secs: keeps jumping
                                   sad     hangs its head for secs (1.1), then straightens
                                   sit     down on the floor for secs. Without secs: until the player has had enough
                                   hurt    knocked off its feet: flies back (or where push() sends it), lands sitting, sees stars
                                           for secs (.3) and gets up. About 1.3 s in all
                                   null, 'idle'   lets the one that is on come to its end
                                   peck and throw leave the legs alone, so they work at a run. The others take the whole body, and
                                   the player waits. sad and sit without secs end early if the player lets go of the stick and pushes
                                   it again, or jumps. A new move cuts the old one short. The promise is kept when the move is over:
                                   true if it was whole
     doing                         the name of the move that is on, or null
     freeze(true | 'calm' | false) true: a statue, cold and on its toes, that strains when the player pushes. 'calm': it only stays
                                   put, for a talk or a panel. Either way the camera still turns.   frozen: as it was set
   }
   Sounds are asked for by what happens, through the motor's events: carry drop peck throw cheer knock (and land, flap, strain). */
import { act, face, freeze, push, put } from '../player/motor.js';

export function createHero({ motor, avatar }) {
  const h = {
    get x() { return motor().body.x; },
    get y() { return motor().body.y; },
    get z() { return motor().body.z; },
    get yaw() { return motor().yaw; },
    set yaw(v) { const m = motor(); m.yaw = v; m.facing = null; },
    get grounded() { return motor().body.grounded; },
    get speed() { return motor().rate; },
    set speed(v) { motor().rate = Math.max(0, +v || 0); },
    get carrying() { return avatar.carrying; },
    get doing() { return motor().doing?.name ?? null; },
    get frozen() { return motor().frozen; },

    place(x, z, yaw, y) { put(motor(), x, z, yaw, y); },
    face(x, z) { face(motor(), x, z); },
    push(vx = 0, vy = 0, vz = 0) { push(motor(), vx, vy, vz); },
    freeze(on = true) { freeze(motor(), on); },

    carry(object, o) {
      const m = motor(), old = avatar.carry(object ?? null, o);
      if (object) m.events.push({ type: 'carry', weight: avatar.load.weight });
      else if (old) m.events.push({ type: 'drop', x: m.body.x, z: m.body.z });
      return old;
    },
    throw(to) {
      const m = motor();
      let gone = false;
      return new Promise(done => act(m, 'throw', { hit: () => { gone = true; avatar.launch(m, to, done); }, end: () => { if (!gone) done(null); } }));
    },
    act(name, secs) {
      const m = motor();
      if (!name || name === 'idle') { act(m, null); return Promise.resolve(false); }
      if (name === 'throw') return h.throw();
      return new Promise(done => act(m, name, { secs, hit: name === 'peck' ? () => done(true) : undefined, end: done }));
    }
  };
  return h;
}

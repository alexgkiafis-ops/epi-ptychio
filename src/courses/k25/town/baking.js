/* The baker's hands and feet. Moves yield seconds of game time, a movement over that time, or a condition to wait for.
   run takes one such sequence. Discarding it at the door stops it at once, even halfway between the oven and the chain.
   After the repair the same moves make a round of about 24 seconds. A call interrupts it to take out whatever is in. */
import { AT } from './oven.js';

const mouth = [7.28, 17.57, 2.64], dough = [7.33, 18.8, 1.33], door = [7.18, 19.98, 0], chain = [AT.pulls[0], AT.pulls[2], -2.02];
const show = [5.6, 22.4, -.28], counter = [8.22, 19.86, 2.63];
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function run(steps) {
  let wait, t = 0;
  return dt => {
    for (;;) {
      if (typeof wait === 'function') { if (!wait()) return false; }
      else if (wait) {
        const secs = wait.secs ?? wait;
        t += dt; wait.each?.(Math.min(1, t / secs));
        if (t < secs) return false;
      }
      const step = steps.next();
      if (step.done) return true;
      wait = step.value; dt = t = 0;
    }
  };
}

export function baking(pop, oven) {
  const who = pop.actors.baker, p = { y: 3 };
  let held = false, tray = null;
  const face = (pose, yaw = p.yaw) => { p.pose = pose; p.yaw = yaw; };
  function hold() {
    if (held) return;
    held = true; Object.assign(p, { x: who.x, z: who.z, yaw: who.yaw, pose: 'idle', gone: 0 });
    pop.hold('baker', () => p);
  }
  function carry(state) {
    if (p.tool) p.tool.rotation.set(0, 0, 0);
    p.tool = !state ? null : state === 'parcel' ? oven.parcel : oven.tools[state];
    face(p.tool ? 'hold' : 'idle');
  }
  function clear() { carry(null); tray = null; oven.put('mouth').smoke(false); who.look(null); }
  function release() { clear(); held = false; pop.hold('baker', null); }

  function* walk([x, z, yaw]) {
    const { x: a, z: b, yaw: start, gone } = p, d = Math.hypot(x - a, z - b), to = Math.atan2(x - a, z - b);
    who.look('ahead');
    if (d > .05) {
      p.pose = 'walk';
      yield { secs: d / 2.12, each(k) {
        p.x = a + k * (x - a); p.z = b + k * (z - b); p.gone = gone + k * d;
        p.yaw = to + turn(to, start) * Math.max(0, 1 - k * d * 3) + turn(to, yaw) * Math.max(0, 1 - (1 - k) * d * 3);
      } };
    }
    face(p.tool ? 'hold' : 'idle', yaw);
  }
  /* The left jamb is between the chain and the oven. Cross the threshold straight on. */
  function* inside(at) {
    if (p.x < 6.7 || p.z > 20.25 || p.x > 8) yield* walk(door);
    yield* walk(at);
  }
  function* ready() {
    hold(); yield* inside(dough); face('stoop'); yield .32; carry('raw');
    yield* walk([7.24, 19.37, -.46]); p.tool.rotation.x = .33; who.look('hero');
  }
  function* put() {
    p.tool.rotation.x = 0;
    yield* walk(mouth); face('give'); yield .36;
    carry(null); tray = 'raw'; oven.put('mouth', 'raw'); yield .2;
  }
  function* flip(burn = false) {
    yield* inside(mouth); face('stoop'); yield .26;
    /* Show the half turn broadside, before she puts it back. */
    oven.put('mouth'); carry('raw'); yield* walk([7.21, 19.03, -.34]);
    yield { secs: .92, each(k) { p.tool.rotation.set(.54 * Math.sin(Math.PI * k), Math.PI * k, 0); } };
    yield* walk(mouth);
    face('give', mouth[2]); yield .3; carry(null);
    tray = burn ? 'black' : 'turned'; oven.put('mouth', burn ? 'black' : 'gold').smoke(burn); yield burn ? .85 : .2;
  }
  function* pull() {
    yield* walk(door); yield* walk(chain);
    face('point'); yield .24; who.look('hero');
  }
  function* take(state, outside = false) {
    if (!state) carry(null);
    yield* inside(mouth); face('stoop'); yield .33;
    tray = null; oven.put('mouth'); carry(state);
    yield* walk(door); if (outside) yield* walk(show);
    face(state ? 'give' : 'think', outside ? -.52 : -.14); who.look('hero');
    yield .48;
  }
  function* serve() {
    yield* walk(counter); face('give'); yield .34;
    carry(null); oven.put('counter', 'gold').steam(true);
  }
  function* serveBurnt() { yield* walk([8.42, 20.38, 2.26]); face('give'); yield .45; carry(null); }
  function* wrap() {
    hold(); yield* inside(door); yield* walk(counter); face('stoop'); yield .45;
    carry('parcel'); face('give', 1.02); yield .47;
  }
  function* knead(secs) { yield* inside(dough); face('write'); yield secs; }
  /* Calls while the oven is empty leave her free to finish her walk. A caller never turns a tray for her. */
  function* round(ring) {
    yield* ready(); yield .5; yield* put(); yield* pull(); ring();
    yield* knead(6); yield* flip(); yield* pull(); ring();
    yield* knead(5);   /* a visitor may have spent the second call while the oven was empty */
    while (tray) { yield* pull(); ring(); yield .8; }
  }
  function* out(state) {
    yield* take(state);
    if (state === 'gold') yield* serve();
    else { yield .5; carry(null); }
    yield* knead(3.2);
  }
  return { hold, clear, release, carry, ready, put, flip, pull, take, serve, serveBurnt, wrap, knead, round, out, get tray() { return tray; }, look() { who.look({ x: AT.door[0], y: AT.door[1], z: AT.door[2] }); } };
}

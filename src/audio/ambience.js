/* What you hear when nobody does anything: wind, birds, air conditioners, a scooter, a wet floor. */
import { COOLERS, EAST, TREES, WET } from '../world/layout.js';
import { glide } from './mixer.js';

const coolers = { x: EAST, z: COOLERS.reduce((sum, [a, b]) => sum + (a + b) / 2, 0) / COOLERS.length };
const wet = { x: (WET.x0 + WET.x1) / 2, z: (WET.z0 + WET.z1) / 2 };
/* Heard only in the yard. every: seconds between two, at least and at most. */
const NOW_AND_THEN = [
  { name: 'chirp', every: [2.5, 9], gain: .3, far: 14, where: r => TREES[Math.floor(r() * TREES.length)] },
  { name: 'coo', every: [9, 26], gain: .42, far: 16, where: r => ({ x: -12 + 24 * r(), z: r() < .5 ? -12 : 12 }) },
  { name: 'drip', every: [1.4, 5], gain: .8, far: 4, where: () => wet },
  { name: 'scooter', every: [45, 110], gain: .2, far: 60, where: r => ({ x: -30, z: r() < .5 ? -30 : 30 }) }
];

export function createAmbience(ctx, mixer, loops, play) {
  const bed = {}, clock = NOW_AND_THEN.map(s => s.every[0] + Math.random() * 2);
  let place = 'silence', quiet = false, last = 0;
  function open(name, wetness = 0) {
    if (bed[name] || !loops[name]) return bed[name];
    const c = mixer.channel('effects', 0, wetness), pan = new StereoPannerNode(ctx), s = new AudioBufferSourceNode(ctx, { buffer: loops[name][0].buffer, loop: true });
    s.connect(pan).connect(c.in); s.start(ctx.currentTime, Math.random() * 3);
    return bed[name] = { c, pan, s, want: 0 };
  }
  function want(name, v, tau) {
    const b = v ? open(name) : bed[name];
    if (!b || Math.abs(b.want - v) < .004 && (v > 0) === (b.want > 0)) return;
    glide(b.c.level, v, tau, ctx.currentTime); b.want = v;
    if (!v) { b.s.stop(ctx.currentTime + tau * 8); delete bed[name]; }
  }
  return {
    bed,
    set(name) { place = name; },
    hush(on) { quiet = on; },
    /** ear: { x, z, yaw, heard(point, far) → { gain, pan } } */
    tick(ear) {
      const now = ctx.currentTime, dt = Math.min(1, now - last), on = quiet ? .25 : 1;
      last = now;
      want('yard', place === 'yard' ? .36 * on : 0, .4);
      want('room', place === 'inside' ? .8 * on : 0, .4);
      const c = ear.heard(coolers, 3.2);
      want('coolers', place === 'yard' && c.gain > .05 ? .45 * c.gain * on : 0, .15);
      if (bed.coolers) glide(bed.coolers.pan.pan, c.pan, .1, now);
      if (place !== 'yard' || quiet) return;
      NOW_AND_THEN.forEach((s, i) => {
        if ((clock[i] -= dt) > 0) return;
        clock[i] = s.every[0] + Math.random() * (s.every[1] - s.every[0]);
        play(s.name, { ...s.where(Math.random), far: s.far, gain: s.gain });
      });
    }
  };
}

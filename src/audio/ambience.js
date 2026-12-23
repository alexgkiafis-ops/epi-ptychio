/* What you hear when nobody does anything: wind, birds, air conditioners, a scooter, a wet floor. Of the yard and the rooms here, and of
   every place that brings its own (AIR in its sounds.js):
     { echo   0 outside … 1 a cave: how much of every sound comes back
       beds   [{ name, loud, x, z, far, on }]      loops that never stop (loops.js). loud 1 is the wind of the yard. With x and z it comes from there,
                                                   and is half as loud `far` metres away. on: 0 is silent until the game asks for it (turn)
       now    [{ name, every: [a, b], gain, at: [[x, z], …], far }] }   effects, now and then: a and b are seconds. Without at, from anywhere around you */
import { COOLERS, EAST, TREES, WET } from '../world/layout.js';
import { glide } from './mixer.js';

const YARD = {
  echo: .16,
  beds: [{ name: 'yard' }, { name: 'coolers', loud: 1.34, x: EAST, z: COOLERS.reduce((sum, [a, b]) => sum + (a + b) / 2, 0) / COOLERS.length, far: 3.2 }],
  now: [
    { name: 'chirp', every: [2.5, 9], gain: .3, at: TREES.map(t => [t.x, t.z]), far: 14 },
    { name: 'coo', every: [9, 26], gain: .42, at: Array.from({ length: 14 }, (_, i) => [-12 + 24 * (i >> 1) / 6, i % 2 ? -12 : 12]), far: 16 },
    { name: 'drip', every: [1.4, 5], gain: .8, at: [[(WET.x0 + WET.x1) / 2, (WET.z0 + WET.z1) / 2]], far: 4 },
    { name: 'scooter', every: [45, 110], gain: .2, at: [[-30, -30], [-30, 30]], far: 60 }
  ]
};
const ROOM = { echo: .5, beds: [{ name: 'room', loud: .69 }], now: [] };

export function createAmbience(ctx, mixer, loops, play) {
  const beds = {};
  let mood = 'silence', own = null, air = null, clock = [], hands = {}, quiet = false, last = 0;
  function want(id, b, v, pan, tau, now) {
    let l = beds[id];
    if (!l) {
      if (!v || !loops[b.loop ?? b.name]) return;
      const c = mixer.channel('effects', 0, 0), p = new StereoPannerNode(ctx, { pan }), s = new AudioBufferSourceNode(ctx, { buffer: loops[b.loop ?? b.name][0].buffer, loop: true });
      s.connect(p).connect(c.in); s.start(now, Math.random() * s.buffer.duration);
      /* Panned to the middle, a sound loses 3 dB. */
      l = beds[id] = { c, p, s, want: 0, pan, full: b.x === undefined ? Math.SQRT2 : 1 };
    }
    if (Math.abs(l.pan - pan) > .02) { glide(l.p.pan, pan, .1, now); l.pan = pan; }
    if (Math.abs(l.want - v) < .004 && (v > 0) === (l.want > 0)) return;
    glide(l.c.level, v * l.full, tau, now); l.want = v;
    if (!v) { l.s.stop(now + tau * 8); l.s.onended = () => l.c.close(); delete beds[id]; }
  }
  const id = b => `${b.loop ?? b.name} ${b.x ?? ''} ${b.z ?? ''}`;
  function choose() {
    /* Silence is only for the music, where a place has an air of its own. */
    const next = own ?? (mood === 'silence' ? null : mood === 'yard' ? YARD : ROOM);
    if (next === air) return;
    air = next; clock = (air?.now ?? []).map(s => s.every[0] + Math.random() * 2);
  }
  return {
    beds,
    set(name) { mood = name; choose(); },
    /** What a place brought, or null: what its mood says. */
    place(a) { own = a ?? null; choose(); },
    get echo() { return air?.echo ?? (mood === 'yard' ? .16 : .5); },
    /** More or less of one bed, 0 to 1, `secs` long. null: as the place said. */
    turn(name, v, secs = .6) { hands[name] = { v, tau: secs / 3 }; },
    /** The game's wishes were for the place it has just left. */
    forget() { hands = {}; },
    hush(on) { quiet = on; },
    /** ear: { x, z, yaw, heard(point, far) → { gain, pan } } */
    tick(ear) {
      const now = ctx.currentTime, dt = Math.min(1, now - last), on = quiet ? .25 : 1, here = air?.beds ?? [];
      last = now;
      for (const k in beds) if (!here.some(b => id(b) === k)) want(k, null, 0, beds[k].pan, .4, now);
      for (const b of here) {
        const h = b.x === undefined ? null : ear.heard(b, b.far ?? 4), hand = hands[b.name];
        want(id(b), b, (b.loud ?? 1) * (hand?.v ?? b.on ?? 1) * on * (h ? h.gain > .05 ? h.gain : 0 : 1), h ? h.pan : 0, hand?.tau ?? (h ? .15 : .4), now);
      }
      if (quiet) return;
      (air?.now ?? []).forEach((s, i) => {
        if ((clock[i] -= dt) > 0) return;
        clock[i] = s.every[0] + Math.random() * (s.every[1] - s.every[0]);
        const a = Math.random() * Math.PI * 2, [x, z] = s.at?.length ? s.at[Math.floor(Math.random() * s.at.length)] : [ear.x + 7 * Math.sin(a), ear.z + 7 * Math.cos(a)];
        play(s.name, { x, z, far: s.far ?? 10, gain: s.gain ?? 1 });
      });
    }
  };
}

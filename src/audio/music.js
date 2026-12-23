/* Plays the score a little ahead of time and fades its layers. All layers share one clock,
   so a layer that comes in late is already at the right place of the piece. */
import { glide } from './mixer.js';
import { BEAT, LENGTH, compose } from './score.js';

const AHEAD = .9, LONGEST = 2.6;
/* How loud each layer is in the mix, and how much of it goes to the echo */
const LAYERS = { lead: [.58, .2], band: [.68, .1], door: [.56, .55], inside: [.35, .7] };
/* Seconds a note takes to die after it is let go. Drums are left to ring. */
const LETGO = { bouzouki: .11, guitar: .05, bass: .05, flute: .05, choir: .2, cello: .05, celesta: .3, pad: .3 };
const MOODS = {
  yard: near => ({ lead: 1 - .6 * near, band: 1 - .75 * near, door: near, inside: 0 }),
  inside: () => ({ lead: 0, band: 0, door: 0, inside: 1 }),
  silence: () => ({ lead: 0, band: 0, door: 0, inside: 0 })
};

export function createMusic(ctx, mixer, band) {
  const notes = compose(), length = LENGTH * BEAT, pans = {};
  const layers = Object.fromEntries(Object.entries(LAYERS).map(([name, [v, wet]]) => {
    const fader = mixer.channel('music', 0, wet);
    return [name, { fader, trim: v, want: 0, awake: false, rest: 0 }];
  }));
  const needs = [...new Set(notes.map(n => n.i))];
  let zero = null, next = 0, round = 0, mood = 'silence', near = 0, off = false;

  const time = (i, r) => zero + r * length + notes[i].t * BEAT;
  const ready = () => needs.every(i => band[i]?.full);
  function pan(layer, p) {
    const id = layer + p;
    if (!pans[id]) { pans[id] = new StereoPannerNode(ctx, { pan: p }); pans[id].connect(layers[layer].fader.in); }
    return pans[id];
  }

  function sound(n, at, now) {
    const from = Math.max(at, now), late = from - at, tones = band[n.i];
    let best = tones[0];
    for (const t of tones) if (Math.abs(t.key - n.n) < Math.abs(best.key - n.n)) best = t;
    const rate = n.n ? 2 ** ((n.n - best.key) / 12) : 1, end = at + n.d * BEAT, fall = LETGO[n.i];
    if (late * rate >= best.buffer.duration) return;
    const s = new AudioBufferSourceNode(ctx, { buffer: best.buffer, playbackRate: rate }), g = ctx.createGain();
    if (late > 0) { g.gain.value = 0; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(n.v, from + .04); } else g.gain.value = n.v;
    s.connect(g).connect(pan(n.l, n.pan));
    s.start(from, late * rate);
    if (fall) { const off = Math.max(end, from + .05); g.gain.setTargetAtTime(0, off, fall); s.stop(off + fall * 7); }
  }

  /** Bring in a layer that was asleep: also the notes that are already sounding. */
  function wake(name, now) {
    layers[name].awake = true;
    if (zero === null) return;
    for (let i = next - 1, r = round; ; i--) {
      if (i < 0) { i = notes.length - 1; if (--r < 0) return; }
      const at = time(i, r);
      if (at < now - LONGEST) return;
      if (notes[i].l === name && (at >= now || (LETGO[notes[i].i] && at + notes[i].d * BEAT > now + .1))) sound(notes[i], at, now);
    }
  }

  function aim(tau) {
    const now = ctx.currentTime, wants = MOODS[mood](near);
    for (const [name, l] of Object.entries(layers)) {
      const want = wants[name];
      if (Math.abs(want - l.want) < .02 && (want > 0) === (l.want > 0)) continue;
      if (want > 0 && !l.awake && !off) wake(name, now);
      /* Loudness adds up as energy, so fade along a square root: the sum stays steady. */
      glide(l.fader.level, l.trim * Math.sqrt(want), tau, now);
      l.want = want; l.rest = want ? Infinity : now + tau * 8;
    }
  }

  return {
    layers, get zero() { return zero; }, get length() { return length; }, get mood() { return mood; },
    set(name, tau = .45) { mood = name; aim(tau); },
    near(v) { near = v; if (mood === 'yard') aim(.35); },
    /** The player turned the music down to nothing: stop playing notes nobody hears. The clock keeps running. */
    set off(v) {
      if (v === off) return;
      off = v;
      for (const [name, l] of Object.entries(layers)) if (off) l.awake = false; else if (l.want > 0) wake(name, ctx.currentTime);
    },
    /** Call often. until: how far ahead to write notes. */
    tick(ahead = AHEAD) {
      const now = ctx.currentTime;
      if (zero === null) { if (mood === 'silence' || !ready()) return; zero = now + .9; }
      for (const l of Object.values(layers)) if (l.awake && now > l.rest) l.awake = false;
      for (;;) {
        const at = time(next, round), n = notes[next];
        if (at > now + ahead) return;
        /* After a long stall, skip what is already over. */
        if (layers[n.l].awake && at > now - .25) sound(n, at, now);
        if (++next === notes.length) { next = 0; round++; }
      }
    }
  };
}

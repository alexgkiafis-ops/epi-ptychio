/* The desk every sound passes through: a volume for music, a volume for effects, one shared echo, a safety limiter. */
import { filter, hiss, shape, tape } from './dsp.js';

/** Move a value smoothly, from wherever it is now. tau: seconds to cover 63% of the way. */
export const glide = (param, to, tau, at) => param.setTargetAtTime(to, at, tau);

/* The limiter only works when many loud sounds fall together. Browsers also make its output louder
   by a fixed amount (the "makeup gain" of the standard), which we take back here. */
const LIMIT = { threshold: -5, knee: 2, ratio: 20, attack: .002, release: .14 }, MAKEUP = 1.3405;

/* Sound bouncing between the walls of a yard: a few early hits, then a short blur. */
function walls(ctx) {
  const n = .95, rate = ctx.sampleRate, buffer = ctx.createBuffer(2, Math.ceil(n * rate), rate);
  for (let c = 0; c < 2; c++) {
    const x = tape(n, rate), r = hiss(31 + c);
    for (let i = 0; i < x.length; i++) x[i] = r();
    shape(filter(filter(x, 'low', 3600, .7, 0, rate), 'high', 180, .7, 0, rate), t => t < .012 ? 0 : .5 * 10 ** (-3 * t / .8), rate);
    for (const [t, g] of [[.017, .5], [.031, -.4], [.047, .34], [.071, -.26], [.089, .2]]) x[Math.round((t + c * .0037) * rate)] += g * 6;
    let e = 0;
    for (const v of x) e += v * v;
    e = 1 / Math.sqrt(e);
    buffer.getChannelData(c).set(x.map(v => v * e));
  }
  return buffer;
}

export function createMixer(ctx) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const out = gain(1 / MAKEUP, ctx.destination), limiter = new DynamicsCompressorNode(ctx, LIMIT);
  limiter.connect(out);
  const master = gain(1, limiter), echo = new ConvolverNode(ctx, { buffer: walls(ctx), disableNormalization: true });
  const tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 20000, Q: .5 });
  const music = gain(0, master), effects = gain(0, master);
  tone.connect(music);
  /* The echo of each side follows that side's own volume. */
  const musicEcho = gain(0, echo), effectsEcho = gain(0, echo);
  echo.connect(master);

  return {
    ctx, out, gain, tone, effects,
    /** A channel: dry sound to its side, and `wet` of it to the echo. */
    channel(side, v = 1, wet = 0) {
      const dry = side === 'music' ? tone : effects, g = gain(v, dry), send = gain(wet, side === 'music' ? musicEcho : effectsEcho);
      g.connect(send);
      return { in: g, level: g.gain, wet: send.gain };
    },
    levels({ music: m, effects: e, mute }, tau = .04) {
      const now = ctx.currentTime;
      /* Ears hear loudness roughly as a square, so half the slider sounds like half the volume. */
      for (const [side, v] of [[music, m], [musicEcho, m], [effects, e], [effectsEcho, e]]) glide(side.gain, v * v, tau, now);
      glide(master.gain, mute ? 0 : 1, tau, now);
    },
    /** Behind the menu the music sounds as if it came from the next room. */
    muffle(on) { glide(tone.frequency, on ? 520 : 20000, on ? .12 : .2, ctx.currentTime); },
    /** Close or open everything, for when the tab is hidden. */
    shut(on, tau = .03) { glide(out.gain, on ? 0 : 1 / MAKEUP, tau, ctx.currentTime); }
  };
}

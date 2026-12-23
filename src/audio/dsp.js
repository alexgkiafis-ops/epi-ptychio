/* Small sound workshop: noise, filters, strings. Plain arrays in and out, so Node can measure everything. */
export const RATE = 44100, TAU = Math.PI * 2;
export const hz = midi => 440 * 2 ** ((midi - 69) / 12);
export const db = v => 10 ** (v / 20);
export const tape = (seconds, rate = RATE) => new Float32Array(Math.ceil(seconds * rate));

/** Repeatable white noise, -1 to 1. */
export function hiss(seed = 1) {
  let s = seed * 2654435761 >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; };
}

/** Standard second-order filter, in place. type: low, high, band, peak (with gain in dB). */
export function filter(x, type, f, q = .707, gain = 0, rate = RATE) {
  const w = TAU * Math.min(f, rate * .49) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (gain / 40);
  const [b0, b1, b2, a0, a1, a2] = {
    low: [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al],
    high: [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al],
    band: [al, 0, -al, 1 + al, -2 * c, 1 - al],
    peak: [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A]
  }[type].map((v, i, all) => v / all[3]);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

/** Filter whose frequency moves: at(t) in Hz, t in seconds. kind: low or band. Returns a new tape. */
export function sweep(x, kind, at, q = 1, rate = RATE) {
  const y = new Float32Array(x.length), k = 1 / q;
  let a = 0, b = 0;
  for (let i = 0; i < x.length; i++) {
    const g = Math.tan(Math.PI * Math.min(at(i / rate), rate * .45) / rate), h = 1 / (1 + g * (g + k));
    const v3 = x[i] - b, v1 = h * (a + g * v3), v2 = b + g * v1;
    a = 2 * v1 - a; b = 2 * v2 - b;
    y[i] = kind === 'low' ? v2 : v1 * k;
  }
  return y;
}

/** Multiply by an envelope: shape(t) with t in seconds. */
export function shape(x, env, rate = RATE) { for (let i = 0; i < x.length; i++) x[i] *= env(i / rate); return x; }
/** Attack then exponential fall. fall: seconds to drop by 60 dB. */
export const hit = (attack, fall) => t => Math.min(1, t / attack) * 10 ** (-3 * Math.max(0, t - attack) / fall);
/** Straight in the middle, round at the top: whatever goes in, never more than 1 comes out. */
export const bend = v => v / Math.cbrt(1 + Math.abs(v) ** 3);
export function mix(into, x, gain = 1, at = 0, rate = RATE) {
  const o = Math.round(at * rate), n = Math.min(x.length, into.length - o);
  for (let i = 0; i < n; i++) into[o + i] += x[i] * gain;
  return into;
}
/** Bring the highest peak to `top`, remove any offset, and make sure it starts and ends in silence. */
export function finish(x, top = .9, fadeIn = .0008, fadeOut = .012, rate = RATE) {
  let mean = 0;
  for (const v of x) mean += v;
  mean /= x.length;
  let max = 1e-9;
  for (let i = 0; i < x.length; i++) { x[i] -= mean; max = Math.max(max, Math.abs(x[i])); }
  const a = Math.max(1, fadeIn * rate), b = Math.max(1, fadeOut * rate), n = x.length;
  for (let i = 0; i < n; i++) x[i] *= top / max * Math.min(1, i / a) * Math.min(1, (n - 1 - i) / b);
  return x;
}

export function sine(seconds, at, rate = RATE) {
  const x = tape(seconds, rate);
  let p = 0;
  for (let i = 0; i < x.length; i++) { x[i] = Math.sin(p); p += TAU * at(i / rate) / rate; }
  return x;
}
/** Sawtooth without the harsh digital edge (polyBLEP). */
export function saw(seconds, at, phase = 0, rate = RATE) {
  const x = tape(seconds, rate);
  let p = phase;
  for (let i = 0; i < x.length; i++) {
    const d = at(i / rate) / rate;
    let v = 2 * p - 1;
    if (p < d) { const t = p / d; v -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; }
    x[i] = v; p += d; if (p >= 1) p--;
  }
  return x;
}
/** Metal, glass, anything that rings: a list of [Hz, gain, seconds to fall]. The same as adding up shape(sine, hit), but ten times faster. */
export function ring(seconds, list, attack = .0008, rate = RATE) {
  const x = tape(seconds, rate), a = attack * rate;
  for (const [f, g, fall] of list) {
    const c = Math.cos(TAU * f / rate), s = Math.sin(TAU * f / rate), d = 10 ** (-3 / (fall * rate));
    let re = 1, im = 0, e = g;
    for (let i = 0; i < x.length; i++) { x[i] += im * e * (i < a ? i / a : 1); const t = re * c - im * s; im = re * s + im * c; re = t; if (i >= a) e *= d; }
  }
  return x;
}
export function noise(seconds, seed = 1, rate = RATE) { const x = tape(seconds, rate), r = hiss(seed); for (let i = 0; i < x.length; i++) x[i] = r(); return x; }

/** A plucked string (Karplus-Strong): a burst of noise going round a loop as long as one period.
    soft 0–1: how dull the pluck is. mute 0–.5: how fast the high notes die. fall: seconds to -60 dB. pick: where along the string. */
export function string(f, seconds, { soft = .4, mute = .2, fall = 2.5, pick = .15, seed = 1, rate = RATE } = {}) {
  const period = rate / f, total = period - mute, len = Math.floor(total - .2), d = total - len, c = (1 - d) / (1 + d), g = 10 ** (-3 / (f * fall));
  const r = hiss(seed), burst = tape(Math.ceil(period) / rate, rate);
  let low = 0;
  for (let i = 0; i < burst.length; i++) burst[i] = low = low * soft + r() * (1 - soft);
  const back = Math.max(1, Math.round(period * pick)), line = new Float32Array(len), y = tape(seconds, rate);
  let p = 0, lastA = 0, lastLow = 0, lastAp = 0;
  for (let i = 0; i < y.length; i++) {
    const a = line[p], l = (1 - mute) * a + mute * lastA, ap = c * l + lastLow - c * lastAp;
    lastA = a; lastLow = l; lastAp = ap;
    const v = (i < burst.length ? burst[i] : 0) - (i >= back && i - back < burst.length ? burst[i - back] : 0) + ap * g;
    line[p] = v; p = p + 1 === len ? 0 : p + 1; y[i] = v;
  }
  return y;
}

/** One turn of a wave, from the strength of its overtones. Each overtone starts at a moment of its own,
    so that several players on nearly the same note shimmer, instead of lining up into a spike every now and then. */
export function turn(gains, seed = 1) {
  const x = new Float32Array(2049), r = hiss(seed);
  gains.forEach((g, k) => { const p = r() * Math.PI; if (g) for (let i = 0; i < 2048; i++) x[i] += g * Math.sin((k + 1) * i * TAU / 2048 + p); });
  x[2048] = x[0];
  return x;
}
/** Plays a turn round and round: at(t) in Hz. */
export function wave(seconds, at, table, phase = 0, rate = RATE) {
  const x = tape(seconds, rate);
  let p = phase;
  for (let i = 0; i < x.length; i++) { const v = p * 2048, k = v | 0; x[i] = table[k] + (table[k + 1] - table[k]) * (v - k); p += at(i / rate) / rate; if (p >= 1) p--; }
  return x;
}

/* Ears for those who have none: how loud a sound is to a person, and where in the range it sits.
   Plain arrays in, so it runs in the background worker, in Node and in the page. */
import { RATE, filter } from './dsp.js';

/** Loudness is measured over the best SPAN seconds of a sound: about as long as the ear needs to make up its mind. */
export const SPAN = .2;

/** The sound as the ear weighs it (the K filter of ITU-R BS.1770, for any rate): deep rumble counts little, the top a bit more. */
export function weigh(x, rate = RATE) {
  let K = Math.tan(Math.PI * 1681.974450955533 / rate), Q = .7071752369554196, a = 1 + K / Q + K * K;
  const V = 10 ** (3.999843853973347 / 20), W = V ** .4996667741545416;
  const b0 = (V + W * K / Q + K * K) / a, b1 = 2 * (K * K - V) / a, b2 = (V - W * K / Q + K * K) / a, a1 = 2 * (K * K - 1) / a, a2 = (1 - K / Q + K * K) / a;
  K = Math.tan(Math.PI * 38.13547087602444 / rate); Q = .5003270373238773; a = 1 + K / Q + K * K;
  const c1 = 2 * (K * K - 1) / a, c2 = (1 - K / Q + K * K) / a, y = new Float32Array(x.length);
  let p1 = 0, p2 = 0, q1 = 0, q2 = 0;
  for (let i = 0; i < x.length; i++) {
    const w = x[i] - a1 * p1 - a2 * p2, u = b0 * w + b1 * p1 + b2 * p2, v = u - c1 * q1 - c2 * q2;
    p2 = p1; p1 = w; y[i] = v - 2 * q1 + q2; q2 = q1; q1 = v;
  }
  return y;
}

/** Energy → LUFS. The sound comes out of both speakers, which counts twice. */
export const lufs = energy => -.691 + 10 * Math.log10(2 * energy + 1e-14);

/** Energy of every hundredth of a second, weighed. The first number is the start of the sound. */
export function pulse(x, rate = RATE) {
  const y = weigh(x, rate), n = rate / 100, out = new Float32Array(Math.ceil(x.length / n));
  for (let i = 0; i < y.length; i++) out[Math.min(out.length - 1, i / n | 0)] += y[i] * y[i] / n;
  return out;
}
/** The highest sample. */
export function crest(x) { let peak = 0; for (const v of x) { const a = v < 0 ? -v : v; if (a > peak) peak = a; } return peak; }
/** Below this a laptop or a phone plays nothing. */
export const SMALL = 180;
const small = (x, rate) => filter(filter(x.slice(), 'high', SMALL, .54, 0, rate), 'high', SMALL, 1.31, 0, rate);

function best(x, rate, span) {
  const p = pulse(x, rate), n = Math.min(p.length, Math.round(span * 100));
  let sum = 0, top = 0;
  for (let i = 0; i < p.length; i++) { sum += p[i] - (i >= n ? p[i - n] : 0); if (sum > top) top = sum; }
  /* A sound shorter than the span still has the whole span to be heard in. */
  return lufs(top / (span === Infinity ? n : Math.round(span * 100)));
}
/** { loud: LUFS over the best `span` seconds (Infinity: on the whole), peak: highest sample, long: seconds }. Loud is halfway between
    what good speakers play and what is left of it on a laptop, so that a deep thump is neither lost on the one nor a blow on the other. */
export function heard(x, rate = RATE, span = SPAN) {
  const big = best(x, rate, span), little = best(small(x, rate), rate, span);
  return { loud: (big + Math.max(little, big - 24)) / 2, big, little, peak: crest(x), long: x.length / rate };
}

/** Discrete Fourier transform in place, for lengths that are powers of two. */
export function fourier(re, im) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const r = re[i], m = im[i]; re[i] = re[j]; im[i] = im[j]; re[j] = r; im[j] = m; } }
  for (let len = 2; len <= N; len <<= 1) for (let k = 0; k < len / 2; k++) {
    const c = Math.cos(-2 * Math.PI / len * k), s = Math.sin(-2 * Math.PI / len * k);
    for (let p = k; p < N; p += len) { const q = p + len / 2, tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; }
  }
}

/** The sound through time: a list of slices, each with the strength of N / 2 frequencies, `hop` seconds apart. */
export function slices(x, rate = RATE, N = 1024, hop = .01) {
  const out = [], step = Math.max(1, Math.round(hop * rate));
  for (let o = 0; o < x.length; o += step) {
    const re = new Float64Array(N), im = new Float64Array(N), row = new Float32Array(N / 2);
    for (let i = 0; i < N; i++) re[i] = (x[o + i - N / 2] ?? 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / N));
    fourier(re, im);
    for (let k = 0; k < N / 2; k++) row[k] = re[k] ** 2 + im[k] ** 2;
    out.push(row);
  }
  return out;
}

/** Where the sound sits: { centre: Hz, half of the energy above and half below; body: share of it that a laptop can play (above 180 Hz) } */
export function place(x, rate = RATE) {
  const N = 2048, sum = new Float64Array(N / 2);
  for (const row of slices(x, rate, N, N / 2 / rate)) for (let k = 1; k < N / 2; k++) sum[k] += row[k];
  let all = 0, body = 0, run = 0, centre = 0;
  for (let k = 1; k < N / 2; k++) { all += sum[k]; if (k * rate / N > 180) body += sum[k]; }
  for (let k = 1; k < N / 2 && !centre; k++) { run += sum[k]; if (run > all / 2) centre = k * rate / N; }
  return { centre, body: all ? body / all : 0 };
}

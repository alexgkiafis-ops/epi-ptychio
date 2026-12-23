/* Runs inside the page: renders the game's sound without playing it, and measures it. */
import { createMixer } from '/src/audio/mixer.js';
import { createMusic } from '/src/audio/music.js';
import { workshop } from '/src/audio/workshop.js';

const RATE = 48000;
let shelves;
/** Every sound, as the background worker makes them. */
export function sounds() {
  if (shelves) return shelves;
  shelves = { effects: {}, band: {}, loops: {}, voices: {} };
  for (const [shelf, name, key, rate, x] of workshop()) {
    const buffer = new AudioBuffer({ length: x.length, sampleRate: rate });
    buffer.copyToChannel(x, 0);
    const list = shelves[shelf][name] ??= [];
    list.push({ key, buffer }); list.full = true;
  }
  return shelves;
}

/** Loudness as broadcasters measure it (ITU-R BS.1770): whole piece, and every tenth of a second. */
export function loudness(buffer) {
  const n = buffer.length, hop = Math.round(buffer.sampleRate / 10), blocks = new Float64Array(Math.floor(n / hop));
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const x = buffer.getChannelData(c);
    let a1 = 0, a2 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < blocks.length * hop; i++) {
      const v = x[i], w = v + 1.69065929318241 * a1 - .73248077421585 * a2, y = 1.53512485958697 * w - 2.69169618940638 * a1 + 1.19839281085285 * a2;
      a2 = a1; a1 = w;
      const u = y + 1.99004745483398 * b1 - .99007225036621 * b2, z = u - 2 * b1 + b2;
      b2 = b1; b1 = u;
      blocks[Math.floor(i / hop)] += z * z / hop;
      if (v > peak) peak = v; else if (-v > peak) peak = -v;
    }
  }
  const lufs = e => -.691 + 10 * Math.log10(e + 1e-12), windows = [];
  for (let i = 0; i + 4 <= blocks.length; i++) windows.push((blocks[i] + blocks[i + 1] + blocks[i + 2] + blocks[i + 3]) / 4);
  const mean = list => list.reduce((s, v) => s + v, 0) / (list.length || 1), loud = windows.filter(e => lufs(e) > -70), gate = lufs(mean(loud)) - 10;
  return { lufs: lufs(mean(loud.filter(e => lufs(e) > gate))), peak: 20 * Math.log10(peak + 1e-9), over: windows.map(lufs) };
}

/** script: [[seconds, mood, near], …]. trims: change the volume of layers, e.g. { band: 0 }. */
export async function render(script, secs, { trims = {}, music: volume = 1, from = 0 } = {}) {
  const ctx = new OfflineAudioContext(2, RATE * secs, RATE), mixer = createMixer(ctx), music = createMusic(ctx, mixer, sounds().band);
  mixer.levels({ music: volume, effects: 1, mute: false }, .001);
  Object.entries(trims).forEach(([l, v]) => { music.layers[l].trim *= v; });
  const act = ([, mood, near = 0], first) => { music.near(near); if (music.mood !== mood) music.set(mood, first ? .001 : undefined); };
  act(script[0], true); music.tick(.9);
  const times = new Set([...script.slice(1).map(s => s[0]), ...Array.from({ length: Math.floor(secs / .4) - 1 }, (_, i) => (i + 1) * .4)]);
  for (const t of [...times].sort((a, b) => a - b)) if (t > 0 && t < secs) ctx.suspend(t).then(() => { for (const s of script) if (s[0] === t) act(s); music.tick(1.3); ctx.resume(); });
  return ctx.startRendering();
}

/** Share of energy in bands, in dB relative to the whole. */
export function spectrum(buffer, edges = [40, 120, 300, 800, 2000, 5000, 12000]) {
  const x = buffer.getChannelData(0), N = 4096, sum = new Float64Array(N / 2), re = new Float64Array(N), im = new Float64Array(N);
  for (let o = 0; o + N <= x.length; o += N * 4) {
    for (let i = 0; i < N; i++) { re[i] = x[o + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let len = 2; len <= N; len <<= 1) for (let i = 0, a = -2 * Math.PI / len; i < N; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2, tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c;
      re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
    }
    for (let k = 0; k < N / 2; k++) sum[k] += re[k] ** 2 + im[k] ** 2;
  }
  const all = sum.reduce((s, v) => s + v, 0), at = f => Math.round(f * N / buffer.sampleRate);
  return edges.slice(1).map((e, i) => { let s = 0; for (let k = at(edges[i]); k < at(e); k++) s += sum[k]; return Math.round(100 * s / all); });
}

/** How the volume of each layer moves during a script, without any notes: one channel per layer. */
export async function faders(script, secs) {
  const names = ['lead', 'band', 'door', 'inside'], ctx = new OfflineAudioContext(4, RATE * secs, RATE), mixer = createMixer(ctx), music = createMusic(ctx, mixer, {});
  mixer.out.disconnect();
  const merge = new ChannelMergerNode(ctx, { numberOfInputs: 4 });
  merge.connect(ctx.destination);
  names.forEach((n, i) => { const one = new ConstantSourceNode(ctx); one.connect(music.layers[n].fader.in); music.layers[n].fader.in.connect(merge, 0, i); one.start(); });
  const act = ([, mood, near = 0], first) => { music.near(near); if (music.mood !== mood) music.set(mood, first ? .001 : undefined); };
  act(script[0], true);
  for (const s of script.slice(1)) ctx.suspend(s[0]).then(() => { act(s); ctx.resume(); });
  const b = await ctx.startRendering();
  return names.map((name, i) => {
    const x = b.getChannelData(i), start = RATE / 10;
    let jump = 0;
    for (let k = start; k < x.length; k++) jump = Math.max(jump, Math.abs(x[k] - x[k - 1]));
    return { name, trim: music.layers[name].trim, jump, at: t => x[Math.min(x.length - 1, Math.round(t * RATE))] };
  });
}

/** Writes down what really comes out of a live game. Returns { read() → { time, left } } */
export async function tap(ctx, node) {
  const code = `registerProcessor('tap', class extends AudioWorkletProcessor {
    constructor() { super(); this.x = new Float32Array(2048); this.n = 0; }
    process([i]) { for (let k = 0; k < 128; k++) { if (!this.n) this.at = currentTime + k / sampleRate; this.x[this.n++] = i[0] ? (i[0][k] + (i[1] ?? i[0])[k]) / 2 : 0; if (this.n === 2048) { this.port.postMessage([this.at, this.x]); this.n = 0; } } return true; } })`;
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
  const w = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 }), parts = [];
  w.port.onmessage = e => parts.push(e.data);
  node.connect(w);
  return {
    /** Everything written between two moments of the context's own clock. */
    cut(from, to) {
      const n = Math.round((to - from) * ctx.sampleRate), y = new Float32Array(n);
      for (const [at, x] of parts) { const o = Math.round((at - from) * ctx.sampleRate); if (o < n && o + 2048 > 0) for (let k = Math.max(0, -o); k < 2048 && o + k < n; k++) y[o + k] = x[k]; }
      return y;
    },
    get end() { const p = parts[parts.length - 1]; return p ? p[0] + 2048 / ctx.sampleRate : 0; }
  };
}
export const rms = x => { let s = 0; for (const v of x) s += v * v; return 10 * Math.log10(s / x.length + 1e-14); };

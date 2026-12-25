/* Hears a sounds.js for those who cannot, and draws it. Run it in Node, from the folder of the project:
     timeout 60 tools/cap.sh node src/audio/ear.mjs src/courses/k25/yard/sounds.js picture.png
   It makes every sound the way the workshop does, writes what is worth knowing about each, and says what looks wrong. Not part of the game.
   In the picture up is pitch (a white tick for every octave from 110 Hz, the third one is 440), across is time, below is the strength. */
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { bounce } from './bounce.js';
import { RATE } from './dsp.js';
import { SMALL, heard, place as sits, pulse, slices } from './measure.js';
import { MOST, place } from './workshop.js';

/* ---------- Music on paper ---------- */
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], called = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
const where = (s, t) => `bar ${Math.floor(t / s.bar + .001) + 1} beat ${+(t % s.bar + 1).toFixed(2)}`;
const under = (s, t) => s.harmony.findLast(h => h.t <= t + .001);
/** Two notes a semitone apart that sound together for a beat or more. Quick ones that pass by are fine. together: layers that are heard at once. */
export function clashes(s, together = Object.keys(s.layers)) {
  const list = s.notes.filter(n => n.n > 0 && together.includes(n.l)), out = [];
  list.forEach((a, i) => { for (let j = i + 1; j < list.length && list[j].t < a.t + a.d; j++) { const b = list[j], long = Math.min(a.t + a.d, b.t + b.d) - b.t; if ([1, 13].includes(Math.abs(a.n - b.n)) && long >= 1) out.push(`${where(s, b.t)}: ${a.i} ${called(a.n)} against ${b.i} ${called(b.n)}, for ${long.toFixed(1)} beats`); } });
  return [...new Set(out)];
}
/** Notes of a line that begin a bar outside of the chord, and do not step into one of its notes. */
export function strays(s) {
  const out = [];
  s.crew.forEach((c, p) => {
    if (c.kind !== 'tune' && c.kind !== 'line') return;
    const list = s.notes.filter(n => n.p === p && n.pan === c.pan);
    if (list.every(n => n.n === list[0].n)) return;   /* one note that is held under everything: an ison goes with every chord */
    list.forEach((n, i) => {
      const next = list[i + 1], fits = m => under(s, m.t).tones.includes(m.n % 12);
      if (n.t % s.bar > .01 || fits(n) || next && Math.abs(next.n - n.n) <= 2 && next.t - n.t <= 1.5 && fits(next)) return;
      out.push(`${where(s, n.t)}: ${called(n.n)} of ${c.layer}/${c.role} is not in the chord (${under(s, n.t).tones.map(t => NAMES[t]).join(' ')})`);
    });
  });
  return [...new Set(out)];
}

/* ---------- A picture ---------- */
const W = 300, H = 140, S = 28, GAP = 6, COLS = 4;
/* 3 × 5 dots each, enough for a number in the corner */
const DIGITS = [31599, 11415, 29671, 29647, 23497, 31183, 31215, 29257, 31727, 31695];
function draw(file, tiles) {
  const rows = Math.ceil(tiles.length / COLS), w = COLS * (W + GAP), h = rows * (H + S + GAP), px = Buffer.alloc(w * h * 3, 22);
  const dot = (x, y, r, g, b) => { if (x >= 0 && x < w && y >= 0 && y < h) { const o = (y * w + x) * 3; px[o] = r; px[o + 1] = g; px[o + 2] = b; } };
  tiles.forEach(([, x, rate], n) => {
    const ox = n % COLS * (W + GAP), oy = Math.floor(n / COLS) * (H + S + GAP), secs = x.length / rate, N = secs > 5 ? 4096 : 2048, all = slices(x, rate, N, secs / W), lo = Math.log2(60), hi = Math.log2(14000), top = all.reduce((m, r) => r.reduce((a, v) => Math.max(a, v), m), 1e-20);
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
      const r = all[i], a = 2 ** (hi - (hi - lo) * (j + 1) / H) * N / rate, b = 2 ** (hi - (hi - lo) * j / H) * N / rate;
      let v = 0;
      if (b - a < 1) { const k = (a + b) / 2, q = k | 0; v = (r?.[q] ?? 0) * (1 - k + q) + (r?.[q + 1] ?? 0) * (k - q); } else for (let k = Math.ceil(a); k <= b; k++) v = Math.max(v, r?.[k] ?? 0);
      const u = Math.max(0, 1 + Math.log10(v / top + 1e-20) / 7);
      dot(ox + i, oy + j, 255 * Math.min(1, Math.max(0, 1.6 * u - .25)), 255 * Math.max(0, u - .35) * 1.5, 255 * Math.min(1, .25 + .8 * u) * (1 - Math.max(0, u - .45) * 1.3));
    }
    const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
    for (let i = 0; i < W; i++) { let m = 0; for (let k = Math.floor(i / W * x.length); k < (i + 1) / W * x.length; k++) m = Math.max(m, Math.abs(x[k])); for (let j = 0; j < m / peak * (S - 2); j++) dot(ox + i, oy + H + S - 1 - j, 255, 160, 110); }
    for (let f = 110; f < 14000; f *= 2) for (let i = 0; i < 5; i++) dot(ox + i, oy + Math.round(H * (hi - Math.log2(f)) / (hi - lo)), 255, 255, 255);
    [...String(n + 1)].forEach((d, k) => { for (let q = 0; q < 60; q++) if (DIGITS[d] >> (14 - (Math.floor(q / 6 / 2) * 3 + (q % 6 >> 1))) & 1) dot(ox + W - 22 + k * 8 + q % 6, oy + 4 + Math.floor(q / 6), 255, 255, 255); });
  });
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  const raw = Buffer.concat(Array.from({ length: h }, (_, y) => Buffer.concat([Buffer.from([0]), px.subarray(y * w * 3, (y + 1) * w * 3)])));
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/* ---------- What a sound is like, in words ---------- */
const sign = v => (v > 0 ? '+' : '') + v.toFixed(1);
function about(x, rate) {
  const h = heard(x, rate), n = x.length, peak = h.peak, third = Math.floor(n / 3), { centre, body } = sits(x, rate), early = sits(x.slice(0, third), rate).centre, late = sits(x.slice(third, 2 * third), rate).centre;
  let start = 0; while (start < n && Math.abs(x[start]) < peak * .04) start++;
  /* It is over when it is 30 dB under its best moment. */
  const e = pulse(x, rate), over = e.findLastIndex(v => v > Math.max(...e) / 1000) + 1;
  const move = late / early > 1.25 ? 'goes up' : late / early < .8 ? 'goes down' : 'stays', wrong = [];
  if (start / rate > .03) wrong.push(`nothing is heard for the first ${Math.round(start / rate * 1000)} ms, so it will come after its picture`);
  if (h.little < h.big - 9) wrong.push(`only ${Math.round(body * 100)}% of it is above ${SMALL} Hz: on a laptop it is nearly gone. Add something higher, however soft`);
  return { h, line: `${(over / 100).toFixed(2)} s, around ${Math.round(centre)} Hz, ${move}`, wrong };
}

export async function listen(file, picture, say = console.log) {
  const module = await import(pathToFileURL(resolve(file)).href), id = relative(process.cwd(), resolve(file)), shelf = {}, tiles = [], takes = {};
  const { layers } = module.SCORE ?? {}, trouble = [], wrong = (who, list) => { for (const w of list) trouble.push(`${who}: ${w}`); };
  let beds = [], bytes = 0;
  const twins = [];
  for (const [kind, name, key, rate, x, more] of place(id, module)) {
    if (kind !== 'band') bytes += x?.byteLength ?? 0;
    if (kind === 'fault') trouble.push(key); else if (kind === 'as') twins.push(`${key.name} is ${key.as}`); else if (kind === 'place') { trouble.push(...key.trouble); beds = key.air?.beds ?? []; }
    else if (kind === 'band') (shelf[name] ??= []).push({ key, x, rate, loop: more.loop });
    else if (kind === 'loops') {
      const own = name.split(' ').pop(), n = x.length, bend = k => Math.abs(x[(k + 1) % n] - 2 * x[k % n] + x[(k - 1 + n) % n]);
      let usual = 0; for (let k = 2; k < n - 2; k++) usual = Math.max(usual, bend(k));
      if (Math.max(bend(n - 1), bend(0)) > usual * 1.5) wrong(own, ['it clicks where it starts again. Make it a second longer and use loop()']);
      tiles.push([`bed ${own}`, x, rate, `${(n / rate).toFixed(1)} s, and again from the start`]);
    }
    else if (kind === id) { if (takes[name]) { takes[name][0]++; continue; } const a = about(x, rate); wrong(name, a.wrong); takes[name] = [1]; tiles.push([name, x, rate, a.line, takes[name], `${sign(a.h.loud + 17 + 20 * Math.log10(more.loud))} dB`]); }
  }
  if (tiles.length) say('Sounds. dB: next to a thing that answers the player, with LOUD');
  tiles.forEach(([name, , , line, n, loud], i) => say(`  ${String(i + 1).padStart(2)}  ${name.padEnd(18)} ${(loud ?? '').padStart(8)}  ${line}${n?.[0] > 1 ? `, ${n[0]} takes` : ''}`));
  if (twins.length) say(`Made once: ${twins.join(', ')}`);
  say(`It takes ${(bytes / 2 ** 20).toFixed(1)} MB${module.SCORE ? ' without its instruments' : ''}. At most ${MOST}`);
  if (bytes > MOST * 2 ** 20) trouble.push('Too heavy for a phone. A long sound costs .17 MB a second, and as much again for every take');
  if (beds.length) say(`Air: ${beds.map(b => `${b.name} ${b.loud ?? 1}${b.x === undefined ? '' : ` at ${b.x}, ${b.z}`}`).join(', ')}`);
  if (layers) {
    const s = module.SCORE, minutes = s.length * s.beat;
    say(`Music: ${NAMES[s.key.root]} ${s.key.minor ? 'minor' : 'major'}, ${Math.round(60 / s.beat)} beats a minute, ${s.bar} in a bar, ${s.length / s.bar} bars, ${minutes.toFixed(0)} s until it repeats`);
    for (const [name, l] of Object.entries(layers)) {
      const secs = Math.min(12, minutes), [a, b] = bounce(s, shelf, secs, { loud: k => k === name ? l.trim : 0 });
      tiles.push([name, a.map((v, i) => (v + b[i]) / 2), RATE]);
      say(`  ${String(tiles.length).padStart(2)}  ${name} ${l.on ? '(on from the start)' : '(when the game asks for it)'}`);
      s.crew.forEach((c, p) => { if (c.layer !== name) return; const own = s.notes.filter(n => n.p === p), high = own.filter(n => n.n).map(n => n.n); say(`        ${c.role.padEnd(9)} ${[...new Set(own.map(n => n.i))].join(' ')}, ${own.length} notes${high.length ? ` from ${called(Math.min(...high))} to ${called(Math.max(...high))}` : ''}`); });
    }
    wrong('music', strays(s)); wrong('music', clashes(s));
    if (minutes < 30) wrong('music', [`${minutes.toFixed(0)} s and it starts again. Somebody who is thinking will hear it twenty times: add a part or two`]);
  }
  say(trouble.length ? 'Look at these again:\n' + trouble.map(t => '  - ' + t).join('\n') : 'Nothing looks wrong');
  if (picture && tiles.length) { draw(picture, tiles); say(`Drawn in ${picture}, numbered as above`); }
  return { trouble, tiles };
}
if (process.argv[1] === import.meta.filename) await listen(process.argv[2], process.argv[3]);

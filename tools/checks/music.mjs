/* The music, rendered faster than real time: loudness, limits, loop, fades. */
import { inspect } from '../report.mjs';

await inspect(async (page, ok) => {
  const r = await page.run(async () => {
    const lab = await import('/tools/lab.js'), out = {}, first = { music: .7 };
    /* 97.8 s is exactly one round after .9 s of waiting: play across the seam. */
    const [yard, door, inside, full, late, always] = await Promise.all([
      lab.render([[0, 'yard', 0]], 106, first), lab.render([[0, 'yard', 1]], 24, first), lab.render([[0, 'inside']], 24, first), lab.render([[0, 'yard', 1]], 24),
      lab.render([[0, 'yard', 0], [6.35, 'yard', 1]], 12, { trims: { lead: 0, band: 0 } }), lab.render([[0, 'yard', 1]], 12, { trims: { lead: 0, band: 0 } })
    ]);
    for (const [k, b] of Object.entries({ yard, door, inside, full })) { const l = lab.loudness(b); out[k] = { lufs: l.lufs, peak: l.peak }; }
    /* The same bars, first and second time round */
    const x = yard.getChannelData(0), S = 48000, seg = (from, n) => lab.rms(x.subarray(from * S, (from + n) * S));
    out.seam = Array.from({ length: 14 }, (_, i) => seg(.9 + .5 * i, .5) - seg(.9 + 96 + .5 * i, .5));
    out.before = seg(.9 + 95.5, .5); out.after = seg(.9 + 96, .5);
    /* A layer that wakes up in the middle must be where it would have been anyway. */
    const a = late.getChannelData(0).subarray(9 * S), b = always.getChannelData(0).subarray(9 * S);
    let ab = 0, aa = 0, bb = 0; for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] ** 2; bb += b[i] ** 2; }
    out.same = ab / Math.sqrt(aa * bb);
    const quiet = late.getChannelData(0).subarray(0, 6.3 * S); out.silentBefore = lab.rms(quiet);
    /* Walk to the door, go in, come out, all in a hurry */
    const script = [[0, 'yard', 0], ...Array.from({ length: 20 }, (_, i) => [1 + i * .1, 'yard', (i + 1) / 20]), [4, 'inside'], [6, 'yard', 1], [6.3, 'yard', .5], [7, 'yard', 0], [7.2, 'inside'], [7.4, 'yard', 0]].map(([t, ...s]) => [Math.round(t * 375) / 375, ...s]);
    const f = await lab.faders(script, 12);
    out.jump = Math.max(...f.map(l => l.jump / l.trim));
    /* total loudness of the fades, in dB of energy: 0 is a layer at full volume */
    out.sum = Array.from({ length: 220 }, (_, i) => 10 * Math.log10(f.reduce((s, l) => s + (l.at(.5 + i * .05) / l.trim) ** 2, 0)));
    out.end = f.map(l => l.at(11.9) / l.trim);
    return out;
  });
  const n = v => v.toFixed(1);
  ok('yard sits near -25 LUFS at the first settings', Math.abs(r.yard.lufs + 24.8) < 1.5, `${n(r.yard.lufs)} LUFS, peak ${n(r.yard.peak)} dB`);
  ok('the door is a little louder, the classroom a little softer', r.door.lufs > r.yard.lufs && r.door.lufs < r.yard.lufs + 3.5 && r.inside.lufs < r.yard.lufs + .5 && r.inside.lufs > r.yard.lufs - 4, `${n(r.door.lufs)} and ${n(r.inside.lufs)} LUFS`);
  ok('no distortion, even with the slider at the top', r.full.peak < -1, `peak ${n(r.full.peak)} dB`);
  ok('the second round sounds like the first', r.seam.slice(4).every(d => Math.abs(d) < 1.5), 'difference per half second, dB: ' + r.seam.map(n).join(' '));
  ok('no hole at the seam', r.after > r.before - 14 && r.after > -60, `${n(r.before)} dB before, ${n(r.after)} dB after`);
  ok('a layer that wakes up late is in step with the rest', r.same > .97, `correlation ${r.same.toFixed(3)}, silent before that at ${n(r.silentBefore)} dB`);
  ok('fades never jump', r.jump < .0005, `largest step between two samples ${(r.jump * 100).toFixed(4)}% of full volume`);
  ok('fades never leave a hole', Math.min(...r.sum) > -4 && Math.max(...r.sum) < 4, `total stays between ${n(Math.min(...r.sum))} and ${n(Math.max(...r.sum))} dB`);
  ok('back in the yard everything is as it was', Math.abs(r.end[0] - 1) < .01 && Math.abs(r.end[1] - 1) < .01 && r.end[2] < .01 && r.end[3] < .01, r.end.map(v => v.toFixed(3)).join(' '));
}, { begin: false });

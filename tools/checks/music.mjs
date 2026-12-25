/* The music, rendered faster than real time: loudness, limits, loop, fades, and the way from the yard to a place and back.
   Then a visit to every place that brings sounds: is all of it made, and is it let go again? A place that is not open to the players yet only warns. */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from '../browser.mjs';
import { COMING, inspect } from '../report.mjs';

/* The place is the example of docs/sound.md, word for word. */
const EXAMPLE = (await readFile(join(ROOT, 'docs/sound.md'), 'utf8')).match(/```js\n(\/\*[^\n]*sounds\.js[\s\S]*?)```/)[1];
const PLACES = (await readdir(join(ROOT, 'src/courses'), { recursive: true })).filter(f => /(^|[\\/])sounds\.js$/.test(f)).map(f => 'courses/' + f.replaceAll('\\', '/'));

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

  /* ---------- Yard, place, duel, yard ---------- */
  const t = await page.run(async code => {
    const lab = await import('/tools/lab.js'), [{ createMixer }, { createMusic }, { place }] = await Promise.all(['mixer', 'music', 'workshop'].map(f => import(`/src/audio/${f}.js`)));
    const m = await import(URL.createObjectURL(new Blob([code.replace(/'(?:\.\.\/)+audio\//g, `'${location.origin}/src/audio/`)], { type: 'text/javascript' }))), band = { ...lab.sounds().band };
    for (const [shelf, name, key, rate, x, more] of place('example', { SCORE: m.SCORE })) if (shelf === 'band') {
      const buffer = new AudioBuffer({ length: x.length, sampleRate: rate }), list = band[name] ??= [];
      buffer.copyToChannel(x, 0); list.push({ key, buffer, loop: more.loop }); list.full = more.last;
    }
    const S = 48000, secs = 40, ctx = new OfflineAudioContext(2, S * secs, S), mixer = createMixer(ctx), music = createMusic(ctx, mixer, band), diary = [];
    mixer.levels({ music: 1, effects: 1, mute: false }, .001); music.set('yard', .001); music.tick(.9);
    const acts = { 8: () => { music.play(m.SCORE); music.set('inside'); }, 20: () => music.layer('duel', 1), 27.2: () => { music.play(null); music.set('yard'); } };
    for (let i = 1; i < secs * 2.5; i++) { const at = i * .4; ctx.suspend(at).then(() => { acts[+at.toFixed(1)]?.(); music.tick(1.3); diary.push([at, music.zero, music.leaving, Object.values(music.layers).filter(l => l.want).length]); ctx.resume(); }); }
    const b = await ctx.startRendering(), l = lab.loudness(b), x = b.getChannelData(0), part = (a, z) => l.over.slice(Math.round(a * 10), Math.round(z * 10));
    /* A click is a corner in the wave that is sharper than anything the instruments do by themselves. */
    const sharp = (a, z) => { let top = 0; for (let i = a * S + 2; i < z * S; i++) top = Math.max(top, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2])); return top; };
    const home = diary.find(d => d[0] > 8 && d[1] > 8)?.[1] ?? 0, mean = list => 10 * Math.log10(list.reduce((s, v) => s + 10 ** (v / 10), 0) / list.length);
    return { peak: l.peak, yard: mean(part(3, 8)), place: mean(part(13, 20)), duel: mean(part(22, 27)), back: mean(part(33, 39)), ways: [part(8, 12.5), part(27.2, 32)].map(p => [Math.min(...p), Math.max(...p)]), home, leaving: diary.at(-1)[2],
      sharp: [Math.max(sharp(8, 13), sharp(20, 22), sharp(27, 33)), Math.max(sharp(2, 8), sharp(13, 20), sharp(22, 27), sharp(33, 39))] };
  }, EXAMPLE);
  ok('the music of a place is as loud as the yard', Math.abs(t.place - t.yard) < 2.5 && Math.abs(t.back - t.yard) < 3, `${n(t.yard)}, ${n(t.place)}, back ${n(t.back)} LUFS`);
  ok('a duel is louder than the calm before it', t.duel > t.place + 1 && t.duel < t.place + 6, `${n(t.duel)} LUFS`);
  ok('it begins about a second after it was asked for', t.home > 8.5 && t.home < 10.5, `${(t.home - 8).toFixed(2)} s`);
  ok('no hole and no blow on the way', t.ways.every(([low, high]) => low > t.yard - 12 && high < t.yard + 6.5), t.ways.map(([a, z]) => `${n(a)} … ${n(z)}`).join(', then ') + ' LUFS');
  ok('no distortion and no clicks there', t.peak < -1 && t.sharp[0] < t.sharp[1] * 1.6, `peak ${n(t.peak)} dB, sharpest corner ${t.sharp[0].toFixed(3)}, elsewhere ${t.sharp[1].toFixed(3)}`);
  ok('nothing of the old piece is left behind', t.leaving === 0);

  /* ---------- Every place that brings sounds ---------- */
  await page.press('Enter'); await page.until('game.audio.parts.ctx?.state === "running"', 10000);
  const coming = ok.apart(true), of = file => COMING.some(name => file.startsWith(`courses/${name}/`)) ? coming : ok;
  await page.run('game.held = true, 0');   /* or somebody in the yard asks for a sound of the yard */
  for (const file of PLACES) {
    const p = await page.run(async file => {
      const began = performance.now(), made = await Promise.race([game.audio.place(file), new Promise(r => setTimeout(r, 40000, 'late'))]), ms = performance.now() - began, { here, shelves } = game.audio.parts;
      game.audio.mood('inside');
      /* How busy is the computer now? The same sum takes about 60 ms when nothing else runs. */
      const from = performance.now(); let sum = 0; for (let i = 0; i < 3e7; i++) sum += Math.sqrt(i);
      return { made, ms, busy: Math.max(1, (performance.now() - from) / 60 + sum * 0), effects: Object.keys(shelves[file] ?? {}).length, music: !!here.score, air: here.about?.air?.beds?.length ?? 0 };
    }, file);
    of(file)(file, p.made === true && p.ms < 6000 * p.busy, `${p.effects} effects, ${p.music ? 'its own music' : 'no music'}, ${p.air} beds, after ${(p.ms / 1000).toFixed(1)} s${p.busy > 1.5 ? ` on a computer that is ${p.busy.toFixed(1)} times as slow as it is alone` : ''}`);
  }
  coming.flush();
  const kept = await page.run(async () => {
    const { ROOM } = await import('/src/audio/audio.js'), { weight } = game.audio.parts, full = weight(), MB = v => +(v / 2 ** 20).toFixed(1);
    await game.audio.place(null); game.audio.mood('yard');
    await new Promise(r => setTimeout(r, 9000));
    const { shelves } = game.audio.parts, all = new Set(Object.values(shelves).flatMap(s => Object.values(s)).flat().map(t => t.buffer));
    return { full: MB(full), left: MB(weight()), room: MB(ROOM), all: MB([...all].reduce((s, b) => s + b.length * b.numberOfChannels * 4, 0)), files: Object.keys(shelves).filter(s => s.includes('/')) };
  });
  ok('places left long ago are let go', kept.left <= kept.room, `${kept.full} MB of the places, then ${kept.left} (at most ${kept.room}). With the common ones ${kept.all}. Still here: ${kept.files.join(' ')}`);
  const gone = PLACES.find(f => !kept.files.includes(f));
  if (gone) ok('and made again for whoever comes back', await page.run(async file => await game.audio.place(file) && Object.keys(game.audio.parts.shelves[file]).length > 0, gone), gone);
}, { begin: false });

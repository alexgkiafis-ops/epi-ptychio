/* From the yard into the classroom and back, then the menu, mute and a hidden tab: does the sound follow, smoothly? */
import { sleep } from '../browser.mjs';
import { db, inspect, record } from '../report.mjs';

await inspect(async (page, ok) => {
  const { now, level, last } = await record(page);
  await sleep(3000);
  const first = await last(2);
  ok('music plays in the yard', first > -45, db(first));

  /* ---------- The door of Κ25, the classroom, and back ---------- */
  /* Nobody goes to the class without his bag (world/spots.js). */
  await page.run(async () => { (await import('/src/content/bag.js')).takeBag(game); game.choose('music', 1); game.warp(5, 1.2, Math.PI); asked.length = 0; window.moods = []; const m = game.audio.parts.music, id = setInterval(() => moods.push([game.audio.parts.ctx.currentTime, m.layers.lead.want, m.layers.door.want, m.layers.inside.want, game.name]), 50); });
  await sleep(1200);
  const t = await now();
  await page.down('KeyW');
  await page.until('game.name === "k25" && game.mode === "play"', 40000);
  await page.up('KeyW'); await sleep(1800);
  const trip = await page.run(from => {
    const end = game.audio.parts.ctx.currentTime - .1, x = tape.cut(from, end), n = Math.round(.4 * game.audio.parts.ctx.sampleRate), l = [];
    for (let o = 0; o + n <= x.length; o += n / 2) l.push(lab.rms(x.subarray(o, o + n)));
    return { levels: l, asked: asked.map(a => a.name), door: Math.max(...moods.map(m => m[2])), inside: moods.at(-1)};
  }, t);
  ok('the door opens by itself, once', trip.asked.filter(n => n === 'open').length === 1);
  ok('the music of the door comes in on the way', trip.door > .9, `reaches ${(trip.door * 100).toFixed(0)}%`);
  ok('and gives its place to the classroom', trip.inside[3] === 1 && trip.inside[1] === 0 && trip.inside[2] === 0);
  ok('without a gap', Math.min(...trip.levels) > -50, `quietest .4 s: ${db(Math.min(...trip.levels))}, loudest ${db(Math.max(...trip.levels))}`);
  await page.run(() => { asked.length = 0; game.travel('yard', { x: 5, z: -9.5, yaw: 0 }); });
  await page.until('game.name === "yard" && game.mode === "play"', 20000);
  await page.run(() => game.warp(-8, 2, 0)); await sleep(1900);
  ok('outside again, the yard is back', await page.run('(l => l.lead.want === 1 && l.inside.want === 0 && l.door.want === 0)(game.audio.parts.music.layers)'));

  /* ---------- Menu, mute, hidden tab ---------- */
  const treble = async () => { const e = await now(); return page.run((a, b) => { const x = tape.cut(a, b); let s = 0; for (let i = 1; i < x.length; i++) s += (x[i] - x[i - 1]) ** 2; return 10 * Math.log10(s / x.length + 1e-14); }, e - 1.1, e - .1); };
  const open = await treble();
  await page.press('KeyP'); await sleep(1900);
  const menu = await treble();
  ok('in the menu the music moves next door', await page.run('game.mode') === 'menu' && menu < open - 8, `highs drop by ${db(open - menu)}`);
  await page.press('KeyP'); await sleep(1500);
  /* One second of the tune may be a quiet one, so it has three. */
  let after = await treble();
  for (let i = 0; i < 3 && after < menu + 6; i++) { await sleep(1100); after = Math.max(after, await treble()); }
  ok('and comes back', await page.run('game.mode') === 'play' && after > menu + 6, `highs rise by ${db(after - menu)}`);
  await page.press('KeyM'); await sleep(900);
  const muted = await last(.4);
  ok('M closes the sound', muted < -75, db(muted));
  await page.press('KeyM'); await sleep(900);
  ok('M opens it again', await last(.5) > -45);
  const hide = on => page.run(on => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, on);
  await hide(true); await sleep(500);
  ok('a hidden tab is paused and silent', await page.run('game.audio.parts.ctx.state') === 'suspended' && await page.run('game.mode') === 'menu');
  await hide(false); await page.until('game.audio.parts.ctx.state === "running"', 3000);
  await page.press('KeyP'); await sleep(900);
  ok('and wakes up where it was', await page.run('game.mode') === 'play' && await last(.6) > -45);
}, { begin: false, width: 640, height: 360 });

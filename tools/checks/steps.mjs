/* Steps, jumps, doors that stay shut, voices: is the right sound heard at the right moment? */
import { sleep } from '../browser.mjs';
import { db, inspect, patient, record } from '../report.mjs';

await inspect(async (page, ok) => {
  const { pass } = patient(page);
  ok('silent until the first key', await page.run('game.audio.parts.ctx === null'));
  const ear = await record(page);
  ok('the start button answers', await page.run('asked.some(a => a.name === "start")'));

  /* Music off, so that only the effects are heard. First a jump on the spot, then a run. */
  await page.run(() => { game.choose('music', 0); game.warp(-9, 2, Math.PI / 2); game.glide = 1; asked.length = 0; });
  await sleep(2000);
  await page.press('Space'); await pass(.9);
  await page.down('KeyW'); await pass(2.6); await page.up('KeyW'); await sleep(350);
  const heard = await page.run(() => {
    const rate = game.audio.parts.ctx.sampleRate;
    return asked.map((a, i) => {
      const x = tape.cut(a.at - .03, a.at + .1), n = Math.round(.03 * rate), top = y => y.reduce((m, v) => Math.max(m, Math.abs(v)), 0), before = top(x.subarray(0, n)), peak = top(x);
      let k = n; while (k < x.length && Math.abs(x[k]) < Math.max(before * 1.5, peak * .2)) k++;
      return { ...a, delay: k < x.length ? (k - n) / rate * 1000 : null, peak, gap: i && asked[i - 1].name === 'step' ? a.time - asked[i - 1].time : null };
    });
  });
  const steps = heard.filter(h => h.name === 'step'), late = Math.max(...steps.map(s => s.delay ?? 999)), gaps = steps.map(s => s.gap).filter(g => g && g < .4), mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  ok('a step is heard each time a foot lands', steps.length >= 9 && steps.every(s => s.pose % 8 === 1 || s.pose % 8 === 5), `${steps.length} steps, all on poses 1 and 5 of 8`);
  ok('and at that very moment', late < 25, `at most ${late.toFixed(0)} ms later`);
  ok('left and right take turns, four a second', steps.slice(1).every((s, i) => s.foot !== steps[i].foot) && Math.abs(mean - .25) < .02, `${mean.toFixed(3)} s apart`);
  for (const name of ['jump', 'flap', 'land']) { const h = heard.find(h => h.name === name); ok(`${name} is heard`, h && h.peak > .02 && h.delay !== null && h.delay < 30, h ? `peak ${(20 * Math.log10(h.peak)).toFixed(0)} dB, ${h.delay?.toFixed(0)} ms later` : 'never asked'); }

  await page.run(() => { asked.length = 0; game.use(game.spots.find(s => s.id === 'k17')); });
  const t = await ear.now(); await sleep(1500);
  const talk = await ear.level(t + .5, t + 1.3);
  ok('a locked door rattles and then mumbles', await page.run('asked.some(a => a.name === "locked")') && talk > -40 && talk < -15, db(talk));
}, { begin: false, width: 640, height: 360 });

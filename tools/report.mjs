/* Shared by the parts of tools/checks: opens the game, writes one line per check, fails at the end if any failed. */
import { launch, serve } from './browser.mjs';

export async function inspect(work, { built = false, begin = true, ...chromeOptions } = {}) {
  let bad = 0;
  const ok = (label, good, detail = '') => { if (!good) bad++; console.log(`${good ? '  ok ' : 'FAIL '} ${label}${detail === '' ? '' : ': ' + detail}`); };
  const server = await serve({ built }), chrome = await launch(chromeOptions);
  try {
    const page = await chrome.page(server.url);
    await page.until('!!window.game');
    if (begin) await page.run(() => { game.begin(); game.glide = 1; });
    await work(page, ok, server, chrome);
    const logs = page.logs.filter(l => !/AudioContext was not allowed|GPU stall|GL Driver/.test(l));
    ok('nothing complained in the console', !logs.length, logs.slice(0, 4).join(' | '));
  } catch (e) { bad++; console.log('FAIL ', e.message ?? e); }
  await chrome.close(); await server.close();
  process.exit(bad ? 1 : 0);
}
export const db = v => v.toFixed(1) + ' dB';

/** Starts the game as a player would and records what leaves for the speakers.
    In the page: `tape` is the recording, `asked` every sound the game asked for, with its moment. */
export async function record(page) {
  await page.until('Object.keys(game.audio.parts.shelves.voices).length === 5 && Object.values(game.audio.parts.shelves.band).every(l => l.full)', 30000);
  await page.run(async () => {
    window.lab = await import('/tools/lab.js');
    window.asked = []; const { play } = game.audio;
    game.audio.play = (name, o) => { play(name, o); asked.push({ name, surface: o?.surface, foot: o?.foot, pose: game.motor.pose, at: game.audio.parts.ctx?.currentTime ?? 0 }); };
  });
  await page.press('Enter');
  await page.until('game.audio.parts.ctx?.state === "running"', 5000);
  await page.run(async () => { const { ctx, mixer } = game.audio.parts; window.tape = await lab.tap(ctx, mixer.out); game.audio.parts.air.set('silence'); });
  await page.until('game.audio.parts.music.zero !== null', 5000);
  const now = () => page.run('game.audio.parts.ctx.currentTime'), level = (a, b) => page.run((a, b) => lab.rms(tape.cut(a, b)), a, b);
  /** Loudness of the last `n` seconds. */
  const last = async n => { const t = await now(); return level(t - n, t - .1); };
  return { now, level, last };
}

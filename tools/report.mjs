/* Shared by the parts of tools/checks: opens the game, writes one line per check, fails at the end if any failed. */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { OPEN } from '../src/game/places.js';
import { ROOT, launch, serve } from './browser.mjs';

/** The places that are built and not open to the players yet: every folder with a room.js of its own that is not on the list of src/game/places.js. What is wrong there is only said, and
    fails nothing. The day one of them is put on that list it is judged like the others. */
export const COMING = readdirSync(join(ROOT, 'src/courses/k25')).filter(f => f !== 'class' && existsSync(join(ROOT, 'src/courses/k25', f, 'room.js'))).map(f => `k25/${f}`).filter(name => !OPEN.includes(name));

/** ok(label, good, detail) → one line. What is not good fails the part, or if it is soft it is only said.
    ok.note(text)   a line that judges nothing       ok.apart(soft)   another ok, whose lines wait until its flush(): for things that are looked at side by side */
function reporter(count, soft = false, write = console.log) {
  const ok = (label, good, detail = '') => { if (!good) count[soft ? 'soft' : 'bad']++; write(`${good ? '  ok ' : soft ? 'warn ' : 'FAIL '} ${label}${detail === '' ? '' : ': ' + detail}`); };
  ok.note = text => write(`      ${text}`);
  ok.apart = (soft = false) => { const lines = [], own = reporter(count, soft, line => lines.push(line)); own.flush = () => { for (const line of lines.splice(0)) write(line); }; return own; };
  return ok;
}

const QUIET = /AudioContext was not allowed|GPU stall|GL Driver/;
export const complaints = page => page.logs.filter(l => !QUIET.test(l));

export async function inspect(work, { built = false, begin = true, ...chromeOptions } = {}) {
  const count = { bad: 0, soft: 0 }, ok = reporter(count);
  const server = await serve({ built }), chrome = await launch(chromeOptions);
  try {
    const page = await chrome.page(server.url);
    await page.until('!!window.game', 60000);   /* many run on one computer, and then it takes its time */
    if (begin) await page.run(() => { game.begin(); game.glide = 1; });
    await work(page, ok, server, chrome);
    const logs = complaints(page);
    ok('nothing complained in the console', !logs.length, logs.slice(0, 4).join(' | '));
  } catch (e) { count.bad++; console.log('FAIL ', e.message ?? e); }
  await chrome.close(); await server.close();
  process.exit(count.bad ? 1 : 0);
}
export const db = v => v.toFixed(1) + ' dB';

/** To wait for the game and not for the clock on the wall: a busy computer shows fewer pictures in the same time, and that is no fault of the game.
    soon(code)    does it come true, sooner or later? code: as for page.run    pass(secs)   so many seconds of the game go by, when it is played */
export const patient = page => ({
  soon: (code, ms = 8000) => page.until(code, ms).then(() => true, () => false),
  async pass(secs) { const t = await page.run('game.time'); await page.until(`game.time >= ${t + secs}`, 20000 + secs * 1000); }
});

/** Starts the game as a player would and records what leaves for the speakers.
    In the page: `tape` is the recording, `asked` every sound the game asked for, with its moment on the tape (at) and in the game (time). */
export async function record(page) {
  await page.until('Object.keys(game.audio.parts.shelves.voices).length === 5 && Object.values(game.audio.parts.shelves.band).every(l => l.full)', 60000);
  await page.run(async () => {
    window.lab = await import('/tools/lab.js');
    window.asked = []; const { play } = game.audio;
    game.audio.play = (name, o) => { play(name, o); asked.push({ name, surface: o?.surface, foot: o?.foot, pose: game.motor.pose, at: game.audio.parts.ctx?.currentTime ?? 0, time: game.time }); };
  });
  await page.press('Enter');
  await page.until('game.audio.parts.ctx?.state === "running"', 10000);
  await page.run(async () => { const { ctx, mixer } = game.audio.parts; window.tape = await lab.tap(ctx, mixer.out); game.audio.parts.air.set('silence'); });
  await page.until('game.audio.parts.music.zero !== null', 10000);
  const now = () => page.run('game.audio.parts.ctx.currentTime'), level = (a, b) => page.run((a, b) => lab.rms(tape.cut(a, b)), a, b);
  /** Loudness of the last `n` seconds. */
  const last = async n => { const t = await now(); return level(t - n, t - .1); };
  return { now, level, last };
}

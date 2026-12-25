import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* What the browser has kept, and what the game makes of it when it starts. */
let n = 0;
async function start(kept) {
  const store = { 'study-project/settings': kept === undefined ? null : typeof kept === 'string' ? kept : JSON.stringify(kept) };
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem(k, v) { store[k] = String(v); } };
  const m = await import(`../src/settings.js?${n++}`);
  return { ...m, again: () => { m.keep(); return start(store['study-project/settings']); } };
}

test('the picture is sharp from the first time on, and that is the choice of the game', async () => {
  const { settings } = await start();
  assert.deepEqual([settings.lines, settings.picked], ['sharp', false]);
});

test('whoever played before with «Αυτόματη», which nobody had to choose, gets the sharp one too', async () => {
  const { settings, again } = await start({ music: .3, effects: .8, mute: true, lines: 'auto', talk: 'press', mouse: 1.4, fps: false });
  assert.deepEqual([settings.lines, settings.picked, settings.music, settings.mute, settings.mouse], ['sharp', false, .3, true, 1.4]);
  assert.equal((await again()).settings.lines, 'sharp');
});

test('what the player has chosen himself stays', async () => {
  for (const lines of ['sharp', 'normal', 'low']) {
    const { settings } = await start({ lines });
    assert.deepEqual([settings.lines, settings.picked], [lines, true]);
  }
  const s = await start(); s.settings.lines = 'auto'; s.settings.picked = true;
  const t = await s.again(); assert.deepEqual([t.settings.lines, t.settings.picked], ['auto', true]);
});

test('a computer that was busy for a moment gets the sharp picture again at the next start, and only one from which it was taken back three times in a row stays with «Αυτόματη»', async () => {
  /* What main.js does: back() and fine() of the pace. */
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); assert.match(main, /back\(\) \{ settings\.lines = 'auto'; settings\.slow\+\+; keep\(\); \}, fine\(\) \{ if \(settings\.slow\) \{ settings\.slow = 0; keep\(\); \} \}/);
  const back = s => { s.settings.lines = 'auto'; s.settings.slow++; };
  let s = await start({ lines: 'auto', picked: false }); assert.deepEqual([s.settings.lines, s.settings.slow], ['sharp', 0], 'also whoever lost it before this was so');
  for (const lines of ['sharp', 'sharp', 'auto', 'auto']) { back(s); s = await s.again(); assert.deepEqual([s.settings.lines, s.settings.picked], [lines, false]); }
  s = await start({ lines: 'auto', picked: false, slow: 2 }); s.settings.slow = 0; back(s); s = await s.again(); assert.equal(s.settings.lines, 'sharp', 'a good minute in between, and it begins to count again');
  for (const slow of [-4, 'x', null, NaN]) assert.equal((await start({ lines: 'auto', picked: false, slow })).settings.lines, 'sharp');
});

test('what makes no sense is left out', async () => {
  for (const kept of ['no json', 'null', '[]', { lines: 7, music: 'loud', mouse: 90 }, { lines: 'huge' }]) {
    const { settings } = await start(kept);
    assert.deepEqual([settings.lines, settings.picked, settings.music, settings.mouse <= 3], ['sharp', false, .7, true]);
  }
});

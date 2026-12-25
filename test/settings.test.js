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

test('nobody but the player takes the best picture away, and whoever had lost it has it again', async () => {
  for (const kept of [{ lines: 'auto', picked: false }, { lines: 'auto', picked: false, slow: 3 }, { lines: 'normal', picked: false }, { lines: 'low', picked: false, slow: 9 }]) assert.equal((await start(kept)).settings.lines, 'sharp', JSON.stringify(kept));
  for (const file of ['main.js', 'engine/pace.js', 'bench.js']) assert.doesNotMatch(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), /settings\.lines\s*=[^=]/, file);
  const s = await start(); s.settings.lines = 'normal'; s.settings.picked = true; assert.deepEqual([(await s.again()).settings.lines], ['normal'], 'what he has chosen stays');
});

test('what makes no sense is left out', async () => {
  for (const kept of ['no json', 'null', '[]', { lines: 7, music: 'loud', mouse: 90 }, { lines: 'huge' }]) {
    const { settings } = await start(kept);
    assert.deepEqual([settings.lines, settings.picked, settings.music, settings.mouse <= 3], ['sharp', false, .7, true]);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';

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

test('a computer from which it was taken back does not get it again at the next start', async () => {
  const s = await start(); s.settings.lines = 'auto';
  const t = await s.again(); assert.deepEqual([t.settings.lines, t.settings.picked], ['auto', false]);
});

test('what makes no sense is left out', async () => {
  for (const kept of ['no json', 'null', '[]', { lines: 7, music: 'loud', mouse: 90 }, { lines: 'huge' }]) {
    const { settings } = await start(kept);
    assert.deepEqual([settings.lines, settings.picked, settings.music, settings.mouse <= 3], ['sharp', false, .7, true]);
  }
});

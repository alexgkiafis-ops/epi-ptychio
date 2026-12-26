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

test('there is one picture for everybody, «Κανονική», whatever somebody had before', async () => {
  assert.equal((await start()).settings.lines, 'normal');
  for (const kept of [{ lines: 'auto', picked: false }, { lines: 'sharp', picked: true }, { lines: 'low', picked: true }, { lines: 'sharp' }, { lines: 'low', picked: false, slow: 9 }]) { const s = await start({ ...kept, music: .3, mute: true, mouse: 1.4 }); assert.deepEqual([s.settings.lines, s.settings.music, s.settings.mute, s.settings.mouse], ['normal', .3, true, 1.4], JSON.stringify(kept)); assert.equal((await s.again()).settings.lines, 'normal'); }
});

test('nothing in the game changes it, and nobody is offered another one', async () => {
  for (const file of ['main.js', 'engine/pace.js', 'bench.js']) assert.doesNotMatch(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), /settings\.lines\s*=[^=]/, file);
  for (const file of ['ui/ui.js', 'ui/options.js']) assert.doesNotMatch(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), /Εικόνα'|'lines'/, file);
  globalThis.studyLines = 'low'; try { assert.equal((await start({ lines: 'sharp' })).settings.lines, 'low', 'our tools can ask for another one'); } finally { delete globalThis.studyLines; }
});

test('what makes no sense is left out', async () => {
  for (const kept of ['no json', 'null', '[]', { lines: 7, music: 'loud', mouse: 90 }, { lines: 'huge' }]) {
    const { settings } = await start(kept);
    assert.deepEqual([settings.lines, settings.music, settings.mouse <= 3], ['normal', .7, true]);
  }
});

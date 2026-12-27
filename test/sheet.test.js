/* The exam sheet can be put away. A player could not get rid of it on its first page, walked out of the picture with it still before him, and had nothing left to do but look for himself. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enter } from './kit/place.js';
import { LIGHT, TOLLS } from '../src/courses/k25/coast/play.js';
import { SHEET } from '../src/courses/k25/coast/lines.js';

const coast = await import('../src/courses/k25/coast/index.js'), text = o => ({ n: 1, text: JSON.stringify(o) });
const down = { seen: true, hill: 'told', heard: true, met: true, pier: true, hands: 4, rails: { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, letters: true, walked: 6, called: true, light: text({ moves: LIGHT.moves }), lamp: true, wish: true, told: true,
  toll: text({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }), tried: { alarm: true, pass: true }, bridge: true, at: { n: 1, text: 'tolls' } };

/** He goes to Φανή and takes it. */
async function takes(g) {
  const { P, fani } = g.probe; assert.equal(g.goal.text, 'Πάρε το χαρτί που σου δίνει η Φανή');
  for (let i = 0; i < 6 && !g.sheet; i++) {
    const out = g.probe.her.at === 'tolls', at = out ? { x: fani.x + .2, z: fani.z + 1.2 } : P.tollPay; g.stand(at.x, at.z); g.face(out ? fani : P.tollSeat); await g.run(1.2); if (g.offered() === 'fani') { g.act(); await g.run(.3); await g.read(8); }
  }
  assert.ok(g.sheet, 'the sheet lies there');
}

test('he puts it away, or walks off with it, and may have it again', async () => {
  const g = await enter(coast, { mem: structuredClone(down) }), { fani, F } = g.probe, B = F.tolls; for (let i = 0; i < 20 && g.goal?.text !== 'Πάρε το χαρτί που σου δίνει η Φανή'; i++) await g.run(.5);
  await takes(g); g.sheet.leave(); await g.run(1.5); assert.equal(g.sheet, null); await g.read(4); assert.ok(g.said.some(([, t]) => t === SHEET.kept)); assert.ok(!g.mem.sheet, 'it is not written'); assert.ok(g.probe.fani, 'and she is still there');
  await takes(g);
  /* on the drawing nothing happens, wherever he stands on it */
  for (const id of ['locked', 'open', 'alarm']) { const c = B.where({ state: id }); assert.ok(await g.go(c.x, c.z, { near: .5, secs: 20 }), id); await g.run(.4); assert.ok(g.sheet, `he walks to ${id}`); }
  /* and as soon as he leaves it the sheet is gone, before the picture has lost him */
  assert.ok(await g.until(() => !g.sheet || (g.push(-1, 1, .2), false), 6)); assert.ok(B.inside(g.hero.x, g.hero.z, 3.4), `${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}`); await g.run(1); await g.read(4);
  await takes(g); g.sheet.done(); assert.ok(g.mem.sheet); await g.run(3); await g.read(8); assert.ok(g.mem.sheet); g.leave();
});

test('its first page has a way out: Q, and the same button under a finger', async () => {
  const code = await readFile(new URL('../src/ui/exam.js', import.meta.url), 'utf8');
  assert.match(code, /turn: i > 0 \|\| 'away'/); assert.match(code, /back = !at && 'away'/, 'also while the notes still come one after the other'); assert.match(code, /'Άφησέ το'/);
});

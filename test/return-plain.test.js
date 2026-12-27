/* Listen slowly or walk away. The next drawing, its camera and the keys belong to whoever is there now. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { before } from '../src/courses/k25/plain/play.js';
import { EXIT, SWITCH } from '../src/courses/k25/plain/lines.js';
const plain = await import('../src/courses/k25/plain/index.js');
const start = mem => enter(plain, { name: 'k25/plain', shared: { whistle: true, plate: 3 }, mem });

test('one E per line frees the copier and the switch, also coming from the east', async () => {
  const g = await start({ ...before('exit'), red: true });
  for (const [id, lines] of [['backwards', EXIT.hello], ['junction', SWITCH.hello]]) {
    if (id === 'junction') {
      await g.back({ mem: { ...before('switch'), atSwitch: true, owed: ['red#red'] } });
      assert.ok(!g.talking);   /* obsolete save data cannot start a talk */
      await g.go(-52, 12.5, { near: 1 });
    } else g.stand(18, 18);
    for (const line of lines) {
      assert.ok(await g.until(() => g.talking, 15)); await g.run(.7);
      assert.equal(g.talking?.text, Array.isArray(line) ? line[1] : line);
      await g.act();
    }
    await g.run(1); assert.ok(g.probe.lessons.heard(id)); assert.ok(!g.talking);
  }
  g.leave();
});

test('walking away from the lantern round puts the keys and ramp away, and he can try again', async () => {
  const g = await start({ ...before('silo'), atStop: true, tasos: 1, fooled: 2, upto: 3 });
  const t = g.probe.WHO.tasos; await g.run(1);
  for (let i = 0; i < 2; i++) {
    g.stand(t.x + 1, t.z, -Math.PI / 2); await g.run(1.2); assert.equal(g.offered(), 'tasos'); await g.act();
    assert.ok(await g.until(() => g.talking, 5));
    for (let j = 0; j < 3; j++) { await g.read(); await g.run(3); }
    assert.ok(g.probe.doing && g.panel);
    await g.push(1, .05, 2.5); assert.ok(!g.panel && !g.probe.doing && !g.mem.round);
  }
  g.leave();
});

test('at the silo the lens goes round the legs of the sign', async () => {
  const g = await start({ ...before('silo'), atStop: true, tasos: 1 });
  for (const x of [-74.7, -72.1]) {
    g.stand(x, 9, Math.PI); await g.run(.7);
    const eye = g.game.view.camera.position, dx = eye.x - g.hero.x, dz = eye.z - g.hero.z;
    const k = Math.max(0, Math.min(1, ((x - g.hero.x) * dx + (9.6 - g.hero.z) * dz) / (dx * dx + dz * dz)));
    assert.ok(Math.hypot(x - g.hero.x - k * dx, 9.6 - g.hero.z - k * dz) > .16);
  }
  g.leave();
});

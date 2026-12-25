/* W, A, S, D walk and the arrows turn the camera, like the mouse. Neither does the other's job. */
import { sleep } from '../browser.mjs';
import { inspect, patient } from '../report.mjs';

await inspect(async (page, ok) => {
  const { pass, soon } = patient(page), at = () => page.run(() => ({ x: game.motor.body.x, z: game.motor.body.z, yaw: game.camera.yaw, pitch: game.camera.pitch }));
  /** Do something on the most open spot of the yard, looking north. What came of it, once everything has come to rest? */
  const after = async work => {
    /* idle: as if the camera had just been turned, or it would start to drift behind the player by itself. */
    await page.run(() => { game.warp(-7, 3.5, Math.PI, .3); game.camera.idle = 0; });
    const a = await at(); await work(); await pass(.35); const b = await at();
    return { east: b.x - a.x, south: b.z - a.z, yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch };
  };
  /* So long of the game, not of the clock: the first second has a few long frames, and of each the game counts at most .1 s. */
  const hold = (code, secs) => after(async () => { await page.down(code); await pass(secs); await page.up(code); });
  const still = r => Math.hypot(r.east, r.south) < .01, fixed = r => Math.abs(r.yaw) + Math.abs(r.pitch) < .001;
  const deg = v => `${Math.round(v * 180 / Math.PI)}°`, metres = r => `${r.east.toFixed(1)} m east, ${r.south.toFixed(1)} m south`;

  await soon('game.glide >= 1'); await pass(.5);
  for (const [code, turned] of [['ArrowRight', r => r.yaw < -.5 && !r.pitch], ['ArrowLeft', r => r.yaw > .5 && !r.pitch], ['ArrowUp', r => r.pitch < -.3 && !r.yaw], ['ArrowDown', r => r.pitch > .3 && !r.yaw]]) {
    const r = await hold(code, .45);
    ok(`${code} turns the camera and nothing else`, turned(r) && still(r), `${deg(-r.yaw)} right, ${deg(r.pitch)} down`);
  }
  for (const [code, walked] of [['KeyW', r => r.south < -1], ['KeyS', r => r.south > 1], ['KeyA', r => r.east < -1], ['KeyD', r => r.east > 1]]) {
    const r = await hold(code, .45);
    ok(`${code} walks and nothing else`, walked(r) && fixed(r), metres(r));
  }
  const both = await after(async () => { await page.down('KeyW'); await page.down('ArrowRight'); await pass(.55); await page.up('KeyW'); await page.up('ArrowRight'); });
  ok('both at once: it runs in a curve', both.south < -.8 && both.east > .3 && both.yaw < -.5, metres(both));

  const mouse = (type, x, y, buttons) => page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const drag = await after(async () => { await mouse('mousePressed', 300, 150, 1); await sleep(100); for (let x = 300; x <= 420; x += 20) { await mouse('mouseMoved', x, 150, 1); await sleep(20); } await mouse('mouseReleased', 420, 150, 0); });
  ok('the mouse still turns it too', drag.yaw < -.1 && still(drag), `${deg(-drag.yaw)} right`);
  ok('and none of it brought out the phone controls or filled the screen', await page.run('game.input.hands === "keys" && !document.fullscreenElement'));
}, { width: 640, height: 360 });

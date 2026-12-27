/* Three real conversations through main.js and the book on a bench and on the ground.
   27/12/2026. A local array hid shot.js's aside(). The clock advanced but the renderer never got a frame. */
import { inspect } from '../report.mjs';

await inspect(async ({ run, until, press, down, up }, ok) => {
  async function frames(label) {
    const n = await run('game.view.renderer.info.render.frame');
    await until('game.view.renderer.info.render.frame >= ' + (n + 8), 9000);
    ok(label, true);
  }
  async function talk(id) {
    await run(id => {
      const spot = game.spots.find(s => s.id === id), a = spot.who ?? spot;
      game.warp(a.x, a.z + 1.1, Math.PI, .2, a.y); game.step(.05, 2);
      spot.do();
    }, id);
    await until('game.ui.saying');
    await frames('the picture moves while ' + id + ' speaks in ' + await run('game.name'));
    for (let i = 0; i < 32 && await run('game.ui.saying'); i++) { await press('Enter', 15); await run('game.step(.05, 4)'); }
    await until('!game.ui.saying'); await run('game.stage.cut();game.step(.05,16)');
  }
  await talk('granny');
  await run(async () => { (await import('/src/content/bag.js')).takeBag(game); await game.travel('k25/town'); });
  await talk('donkey');
  await run('game.mem.old = true; game.mem.master = 1');
  for (const seat of [true, false]) {
    await run(seat => { game.warp(8.13, seat ? 4.2 : 0, 0, .2, 14); game.step(.05, 4); }, seat);
    await press('KeyB');
    await until('game.lap.on');
    await run('game.lap.skip()');
    await until('game.lap.shown');
    ok(seat ? 'on the bench' : 'on the ground', await run("game.hero.doing === 'seat'") === seat);
    await press('Escape');
    await until('game.lap.going');
    await run('game.lap.skip()');
    await until("game.mode === 'play'");
    if (seat) { await frames('the bench comes back'); await press('KeyE'); }
    await until('!game.hero.doing');
    const z = await run('game.hero.z');
    await down('KeyS'); await frames('he walks on after closing the book'); await up('KeyS');
    ok('he moved', Math.abs(await run('game.hero.z') - z) > .05);
  }
  await run("game.travel('k25/plain')");
  await talk('driver');
}, { width: 720, height: 405 });

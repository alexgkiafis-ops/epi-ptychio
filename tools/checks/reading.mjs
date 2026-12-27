/* Three real conversations through main.js and the book on a bench and on the ground.
   27/12/2026. A local array hid shot.js's aside(). The clock advanced but the renderer never got a frame. */
import { inspect } from '../report.mjs';

await inspect(async ({ run, until, press, down, up, size }, ok) => {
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
    /* He sits on the bench himself, as a player does, and only then takes out the book. By itself it never seats him anywhere but where he stands. */
    if (seat) { await until("game.spots.some(s => s.when?.() !== false && Math.hypot(s.x - game.hero.x, s.z - game.hero.z) < 2)"); await press('KeyE'); await until("game.hero.doing === 'seat'"); await run('game.step(.05, 24)'); }
    await press('KeyB');
    await until('game.lap.on');
    await run('game.lap.skip()');
    await until('game.lap.shown');
    ok(seat ? 'on the bench' : 'on the ground', await run("game.hero.doing === 'seat'") === seat);
    if (seat) {
      await size(1920, 1080);
      ok('large names on the spread', await run(() => {
        const tag = document.createElement('div'), name = tag.appendChild(document.createElement('b'));
        tag.className = 'mate tag'; document.querySelector('.mates').appendChild(tag);
        const size = parseFloat(getComputedStyle(name).fontSize); tag.remove();
        return size >= 22;
      }));
      await size(844, 390);
      await run('game.ui.chat.with(1)');
      await until("document.querySelector('.online').classList.contains('company')");
      ok('one labelled write button on a low screen', await run(() => {
        const button = document.querySelector('.online');
        return getComputedStyle(button, '::before').content.includes('Γράψε') && !document.querySelector('.chat .write').offsetWidth;
      }));
      await size(390, 844);
      await run("document.querySelector('.held.on').shadowRoot.querySelector('#search').click()");
      await until("document.querySelector('.held.on').shadowRoot.querySelector('input[type=search]')?.clientWidth > 0");
      ok('the whole search hint fits', await run(() => {
        const input = document.querySelector('.held.on').shadowRoot.querySelector('input[type=search]'), c = document.createElement('canvas').getContext('2d');
        c.font = getComputedStyle(input, '::placeholder').font;
        return c.measureText(input.placeholder).width + 12 < input.clientWidth;
      }));
      await run("document.querySelector('.held.on').shadowRoot.querySelector('.bar button').click();game.ui.chat.with(null)");
      await size(720, 405);
    }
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
  /* 27/12/2026. A pause used to leave him reading in mid-air. Hold the
     clock so that even a slow machine sends the second Escape in the film. */
  await run('game.warp(10,0,0,.2,14); game.step(.05,5);game.held=true');
  await press('Space', 15); await run('game.step(.04,4)');
  await press('Escape', 15);
  ok('pause in midair', await run("game.mode === 'menu' && !game.hero.grounded"));
  await press('KeyB', 15); await run('game.step(.04,30)');
  ok('he lands before reading', await run('game.lap.on && game.hero.grounded'));
  await press('Escape', 15); await run('game.step(.05,2)');
  await press('Escape', 15);
  await until("!game.lap.reads");
  await run('game.step(.04,3);game.held=false');
  ok('two Escapes skip both ways', await run('!game.lap.on'));
  await until("game.mode === 'play'");
  await run("game.travel('k25/plain')");
  await talk('driver');
}, { width: 720, height: 405 });

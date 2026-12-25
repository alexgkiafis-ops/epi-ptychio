/* The game in the hands: a thumb walks while another finger looks around, and every button answers. Whether it all fits is in sizes.mjs.
   Nothing here waits for the clock: it waits until the thing has happened. With fixed pauses this part failed on every busy or slow computer, at another line each time (25/12/2026). */
import { sleep } from '../browser.mjs';
import { inspect, patient } from '../report.mjs';

await inspect(async (page, ok) => {
  const { soon, pass } = patient(page);
  const at = () => page.run(() => ({ x: game.motor.body.x, z: game.motor.body.z, speed: game.motor.speed, yaw: game.camera.yaw }));
  /** Where an element is, and whether a finger put on its middle would really land on it. */
  const find = s => page.run(s => {
    const el = document.querySelector(s), r = el?.getBoundingClientRect();
    if (!r?.width || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y);
    return { x, y, w: r.width, h: r.height, free: !!top && (el.contains(top) || top.contains(el) && top !== document.body && top.id !== 'ui') };
  }, s);
  /** Presses it as soon as it is there and nothing lies on it. false: it never was. */
  const press = async (s, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) { const p = await find(s); if (p?.free) { await page.tap(p.x, p.y); return true; } } return false; };
  const push = async (id, from, to) => { for (let i = 1; i <= 6; i++) { await page.finger.move(id, from[0] + (to[0] - from[0]) * i / 6, from[1] + (to[1] - from[1]) * i / 6); await sleep(16); } };
  const open = () => page.run(() => { game.ui.hush(); game.warp(-7, 5, Math.PI, .16); game.log.length = 0; });

  /* ---------- Playing ---------- */
  ok('it knows that it is on a phone', await page.run('game.input.hands') === 'touch');
  ok('the start button answers a finger', await press('.title .go', 20000) && await soon('game.mode === "play"'));
  const full = () => soon('document.fullscreenElement === document.documentElement');
  ok('and the game fills the whole screen', await full());
  await open(); await pass(.3);

  const a = await at();
  await page.finger.put(1, 110, 260); await push(1, [110, 260], [110, 190]); await pass(.6);
  const b = await at();
  await page.finger.put(2, 560, 200); await push(2, [560, 200], [660, 200]); await pass(.12);
  const c = await at();
  ok('the thumb walks', b.z < a.z - .5 && Math.abs(b.x - a.x) < .1, `${(a.z - b.z).toFixed(1)} m ahead`);
  ok('another finger turns the camera meanwhile', c.yaw < b.yaw - .3 && c.speed > 3, `${Math.round((b.yaw - c.yaw) * 180 / Math.PI)}° right, still at ${c.speed.toFixed(1)} m/s`);
  await page.finger.lift(2);
  /* Back to open ground, with the thumb still pushing: on a busy computer it has run as far as the van by now. */
  await open(); await pass(.4);
  const jump = await find('button.jump');
  if (jump) { await page.finger.put(3, jump.x, jump.y); await sleep(60); await page.finger.lift(3); }
  const jumped = !!jump && await soon('game.log.some(e => e.type === "jump")'), speed = (await at()).speed;
  ok('and the other thumb jumps', jump?.free && jumped && speed > 3, `${jumped ? 'jumped' : 'did not jump'}, at ${speed.toFixed(1)} m/s`);
  await page.finger.lift(1);
  ok('it stops when the thumb is lifted', await soon('game.motor.speed < .05'));

  /* ---------- Talking ---------- */
  await page.run(() => { game.ui.hush(); game.warp(12, -10.7, Math.PI, .16); });
  ok('the prompt is a button', await press('.prompt') && await soon('game.ui.saying'));
  const typed = await page.run('game.ui.typing');
  ok('a tap on the words shows them all at once', typed && await press('.talk') && await soon('game.ui.saying && !game.ui.typing', 1500));
  await page.tap(560, 90);
  /* A line that has been read leaves with a tap, and the door can be asked again. */
  ok('a tap on the picture sends the line away', await soon('!game.ui.saying', 1500));
  ok('and the prompt is back, and the door speaks again', await press('.prompt') && await soon('game.ui.saying'));
  await open(); await pass(.3);

  /* ---------- Pausing ---------- */
  const settings = () => page.run('JSON.stringify(game.settings)'), kept = await settings();
  ok('the pause button answers', await press('button.halt') && await soon('game.mode === "menu"'));
  await sleep(500);   /* a click that comes late would press what lies there now */
  ok('without pressing anything in the menu under it', await settings() === kept && await page.run('game.mode') === 'menu');
  await page.run('document.exitFullscreen()'); await soon('!document.fullscreenElement');
  ok('and back again, on the whole screen', await press('.pause .go') && await soon('game.mode === "play"') && await full());
  await page.run(() => game.choose('mute', true));
  ok('the crossed-out horn turns the sound back on', await press('.mute') && await soon('!game.settings.mute'));
  await page.run(() => game.choose('mute', false));

  /* ---------- A keyboard joins in ---------- */
  const shown = 'document.querySelector("button.jump").getClientRects().length > 0';
  await page.press('KeyD'); const keys = await soon(`!(${shown})`);
  await page.tap(560, 90);
  ok('the controls leave for a keyboard and return for a finger', keys && await soon(shown));
}, { begin: false, phone: true, width: 844, height: 390 });

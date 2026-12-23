/* The game in the hands: a thumb walks while another finger looks around, and every button answers. Whether it all fits is in sizes.mjs. */
import { sleep } from '../browser.mjs';
import { inspect } from '../report.mjs';

await inspect(async (page, ok) => {
  const mode = () => page.run('game.mode'), at = () => page.run(() => ({ x: game.motor.body.x, z: game.motor.body.z, speed: game.motor.speed, yaw: game.camera.yaw }));
  /** Where an element is, and whether a finger put on its middle would really land on it. */
  const find = s => page.run(s => {
    const el = document.querySelector(s), r = el?.getBoundingClientRect();
    if (!r?.width || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y);
    return { x, y, w: r.width, h: r.height, free: !!top && (el.contains(top) || top.contains(el) && top !== document.body && top.id !== 'ui') };
  }, s);
  const press = async s => { const p = await find(s); if (!p?.free) return false; await page.tap(p.x, p.y); return true; };
  const push = async (id, from, to) => { for (let i = 1; i <= 6; i++) { await page.finger.move(id, from[0] + (to[0] - from[0]) * i / 6, from[1] + (to[1] - from[1]) * i / 6); await sleep(16); } };

  /* ---------- Playing ---------- */
  ok('it knows that it is on a phone', await page.run('game.input.hands') === 'touch');
  await sleep(1200);
  ok('the start button answers a finger', await press('.title .go') && (await sleep(200), await mode() === 'play'));
  const full = () => page.run('document.fullscreenElement === document.documentElement');
  await sleep(300);
  ok('and the game fills the whole screen', await full());
  await page.run(() => { game.warp(-7, 5, Math.PI, .16); game.log.length = 0; }); await sleep(400);

  const a = await at();
  await page.finger.put(1, 110, 260); await push(1, [110, 260], [110, 190]); await sleep(300);
  const b = await at();
  await page.finger.put(2, 560, 200); await push(2, [560, 200], [660, 200]); await sleep(100);
  const c = await at();
  ok('the thumb walks', b.z < a.z - .5 && Math.abs(b.x - a.x) < .1, `${(a.z - b.z).toFixed(1)} m ahead`);
  ok('another finger turns the camera meanwhile', c.yaw < b.yaw - .3 && c.speed > 3, `${Math.round((b.yaw - c.yaw) * 180 / Math.PI)}° right, still at ${c.speed.toFixed(1)} m/s`);
  await page.finger.lift(2);
  /* Back to open ground, with the thumb still pushing: on a busy computer it has run as far as the van by now. */
  await page.run(() => { game.warp(-7, 5, Math.PI, .16); game.log.length = 0; }); await sleep(250);
  const jump = await find('button.jump');
  if (jump) { await page.finger.put(3, jump.x, jump.y); await sleep(60); await page.finger.lift(3); await sleep(120); }
  const jumped = await page.run('game.log.some(e => e.type === "jump")'), speed = (await at()).speed;
  ok('and the other thumb jumps', jump?.free && jumped && speed > 3, `${jumped ? 'jumped' : 'did not jump'}, at ${speed.toFixed(1)} m/s`);
  await page.finger.lift(1); await sleep(900);
  ok('it stops when the thumb is lifted', (await at()).speed < .05);

  /* ---------- Talking ---------- */
  const near = () => page.run(() => { game.ui.hush(); game.warp(12, -10.7, Math.PI, .16); });
  const talk = () => page.run(() => ({ typing: game.ui.typing, saying: game.ui.saying, text: document.querySelector('.talk .text').textContent }));
  await near(); await sleep(400);
  ok('the prompt is a button', await press('.prompt') && (await sleep(150), (await talk()).typing));
  const first = (await talk()).text;
  ok('a tap on the words shows them all at once', await press('.talk') && (await sleep(80), (await talk()).saying && !(await talk()).typing));
  await page.tap(560, 90); await sleep(150);
  /* A line that has been read leaves with a tap, and the next one is asked for. */
  ok('a tap on the picture sends the line away', !(await talk()).saying);
  ok('and the prompt is back for the next one', await press('.prompt') && (await sleep(150), (await talk()).typing) && (await talk()).text !== first);
  await page.run(() => { game.ui.hush(); game.warp(-7, 3.5, Math.PI, .16); }); await sleep(300);

  /* ---------- Pausing ---------- */
  const settings = () => page.run('JSON.stringify(game.settings)'), kept = await settings();
  ok('the pause button answers', await press('button.halt') && (await sleep(500), await mode() === 'menu'));
  ok('without pressing anything in the menu under it', await settings() === kept);
  await page.run('document.exitFullscreen()'); await sleep(300);
  ok('and back again, on the whole screen', await press('.pause .go') && (await sleep(500), await mode() === 'play') && await full());
  await page.run(() => game.choose('mute', true)); await sleep(100);
  ok('the crossed-out horn turns the sound back on', await press('.mute') && (await sleep(100), await page.run('!game.settings.mute')));
  await page.run(() => game.choose('mute', false));

  /* ---------- A keyboard joins in ---------- */
  const shown = async () => !!(await find('button.jump'));
  await page.press('KeyD'); const keys = await shown();
  await page.tap(560, 90); await sleep(100);
  ok('the controls leave for a keyboard and return for a finger', !keys && await shown());
}, { begin: false, phone: true, width: 844, height: 390 });

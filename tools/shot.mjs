/* Pictures of the game, for looking at the design.
     node tools/shot.mjs <folder> <view>…
   A view is name:x,z,yaw,pitch in metres and degrees (yaw 0 looks south, 90 east, 180 north, 270 west), or
     name:title   the start screen        name:menu   the pause menu       name:k25[,x,z,yaw,pitch]  the classroom
     name:say,x,z,yaw,pitch  the same place while pressing E
   Options: --size=1280x720  --phone (touch screen, 844x390 unless told otherwise)  --no-ui  --solids (draws what you can bump into)  --info (draw calls and triangles) */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, serve, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const [folder, ...views] = args.filter(a => !a.startsWith('--'));
if (!folder || !views.length) { console.log('node tools/shot.mjs <folder> name:x,z,yaw,pitch … | name:title | name:menu | name:k25'); process.exit(1); }
const phone = 'phone' in opt, [width, height] = (opt.size ?? (phone ? '844x390' : '1280x720')).split('x').map(Number);
await mkdir(folder, { recursive: true });

const site = await serve(), chrome = await launch({ width, height, phone });
try {
  /* Each picture in its own tab, all at once. */
  await Promise.all(views.map(async v => {
    const [name, spec] = v.split(':'), p = await chrome.page(site.url), parts = spec.split(',');
    await p.until('window.game && document.fonts.ready.then(() => true)');
    const talk = parts[0] === 'say', inside = parts[0] === 'k25', nums = parts.slice(talk || inside ? 1 : 0).map(Number);
    if ('no-ui' in opt) await p.run(`document.getElementById('ui').style.visibility = 'hidden'`);
    if (spec === 'title') await sleep(900);
    else {
      await p.run('game.begin()');
      if (inside) { await p.run(`game.travel('k25')`); await p.until(`game.name === 'k25' && game.mode === 'play'`); await sleep(400); }
      if (nums.length >= 3) await p.run((x, z, yaw, pitch) => game.warp(x, z, yaw * Math.PI / 180, (pitch ?? 9) * Math.PI / 180), ...nums);
      if ('solids' in opt) await p.run('game.showSolids?.()');
      await sleep(450);
      if (talk) { await p.until('game.spot'); await (phone ? p.run('game.use(game.spot)') : p.press('KeyE')); await p.until('game.ui.saying'); await sleep(2600); }
      if (spec === 'menu') { await p.run('game.pause()'); await sleep(600); }
    }
    await p.shot(join(folder, name + '.png'));
    if ('info' in opt) console.log(name, JSON.stringify(await p.run('({ calls: game.view.renderer.info.render.calls, triangles: game.view.renderer.info.render.triangles, size: [game.view.width, game.view.height] })')));
    if (p.logs.length) console.log(name, [...new Set(p.logs)].join('\n'));
  }));
} finally { await Promise.all([chrome.close(), site.close()]); }

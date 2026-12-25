/* Pictures of the game, for looking at the design.
     tools/turn.sh node tools/shot.mjs <folder> <view>…
   A view is name:where. The numbers are metres and degrees: yaw 0 looks south, 90 east, 180 north, 270 west, pitch is how far down.
     name:x,z,yaw,pitch                     the yard
     name:place/k25/gate[,x,z,yaw,pitch]    any place of src/game/places.js. Without numbers, where you come in
     name:k25[,x,z,yaw,pitch]               the same as place/k25
     name:say,…                             any of these while pressing E: name:say,x,z,yaw,pitch or name:say,place/k25,x,z,yaw,pitch
     name:title                             the start screen      name:menu   the pause menu
   Options: --size=1280x720  --phone (touch screen, 844x390 unless told otherwise)  --reach=1…2.5 (implies --sharp)  --sharp (the picture as most players see it)  --no-ui  --solids (draws what you can bump into)
            --info (draw calls, triangles and memory of the pictures)  --save=progress.json (the world as this progress left it)
   For a picture in the middle of something that happens, play up to it: tools/play.mjs. */
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, serve, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const reach = Number(opt.reach ?? 1);
if (!(reach >= 1 && reach <= 2.5)) throw new Error('--reach must be between 1 and 2.5');
const [folder, ...views] = args.filter(a => !a.startsWith('--'));
if (!folder || !views.length) { console.log('node tools/shot.mjs <folder> name:x,z,yaw,pitch … | name:place/k25/gate[,x,z,yaw,pitch] | name:say,… | name:title | name:menu'); process.exit(1); }
const phone = 'phone' in opt, [width, height] = (opt.size ?? (phone ? '844x390' : '1280x720')).split('x').map(Number), DEG = Math.PI / 180;
const TABS = 3;   /* at once: each is a whole game, and more of them run out of memory */
await mkdir(folder, { recursive: true });

const site = await serve(), chrome = await launch({ reach, width, height, phone, lines: 'sharp' in opt || 'reach' in opt ? 'sharp' : 'normal' });
const loaded = 'window.game && document.fonts.ready.then(() => true)';

/** All tabs have one storage between them, so this is done once, before any of them. */
async function remember(file) {
  const text = await readFile(file, 'utf8'), p = await chrome.page(site.url);
  await p.until(loaded);
  const r = await p.run(`import('/src/game/save.js').then(m => { m.save.reset(); return m.save.merge(${JSON.stringify(text)}); })`);
  if (!r.ok) throw new Error(`${file}: ${r.error}`);
  await p.run(`dispatchEvent(new Event('pagehide'))`);
  await p.close();
}

async function picture(v) {
  const cut = v.indexOf(':'), name = v.slice(0, cut), spec = v.slice(cut + 1);
  if (cut < 1) throw new Error('a view is name:where');
  const parts = spec.split(','), talk = parts[0] === 'say' && parts.shift(), place = parts[0].startsWith('place/') ? parts[0].slice(6) : parts[0] === 'k25' ? 'k25' : null;
  const nums = (place ? parts.slice(1) : parts).map(Number), screen = ['title', 'menu'].includes(spec);
  if (!screen && (nums.some(Number.isNaN) || nums.length < 3 && (nums.length || !place))) throw new Error(`«${spec}» is no place to stand: it needs x,z,yaw and maybe pitch`);
  const p = await chrome.page(site.url);
  try {
    await p.until(loaded);
    if ('no-ui' in opt) await p.run(`document.getElementById('ui').style.visibility = 'hidden'`);
    if (spec === 'title') await sleep(900);
    else {
      await p.run('game.begin()');
      if (place) {
        await p.run(name => { void game.travel(name); }, place);
        await p.until(`game.mode !== 'travel'`, 40000);
        const [name, mode] = await p.run('[game.name, game.mode]');
        if (name !== place) throw new Error(`${place} did not open, the player is in ${name} (${mode})`);
        await sleep(400);
      }
      if (nums.length) await p.run((x, z, yaw, pitch) => game.warp(x, z, yaw, pitch), nums[0], nums[1], nums[2] * DEG, (nums[3] ?? 9) * DEG);
      if ('solids' in opt) await p.run('game.showSolids?.()');
      await sleep(450);
      if (talk) { await p.until('game.spot', 5000); await (phone ? p.run('game.use(game.spot)') : p.press('KeyE')); await p.until('game.ui.saying', 5000); await sleep(2600); }
      if (spec === 'menu') { await p.run('game.pause()'); await sleep(600); }
    }
    await p.shot(join(folder, name + '.png'));
    if ('info' in opt) console.log(name, JSON.stringify(await p.run(info)));
  } finally {
    if (p.logs.length) console.log(name, [...new Set(p.logs)].join('\n'));
    await p.close();
  }
}

/** What the last picture cost. textures: MB of what this place put on the graphics card, small copies included. */
function info() {
  const { render } = game.view.renderer.info, seen = new Set();
  let bytes = 0;
  game.place.scene.traverse(o => {
    for (const m of [o.material].flat()) for (const t of Object.values(m ?? {})) {
      const s = t?.isTexture && !seen.has(t.source) && t.source.data;
      if (s) { seen.add(t.source); bytes += (s.width ?? 0) * (s.height ?? 0) * 4 * (t.generateMipmaps ? 4 / 3 : 1); }
    }
  });
  return { calls: render.calls, triangles: render.triangles, textures: +(bytes / 2 ** 20).toFixed(1), size: [game.view.width, game.view.height] };
}

try {
  if (opt.save) await remember(opt.save);
  const waiting = [...views];
  await Promise.all(Array.from({ length: TABS }, async () => {
    while (waiting.length) { const v = waiting.shift(); await picture(v).catch(e => { console.log(`${v}  FAILED: ${e.message}`); process.exitCode = 1; }); }
  }));
} finally { await Promise.all([chrome.close(), site.close()]); }

/* Strips of pictures of somebody who goes through the wheat of the Κάμπος, every tenth of a second of the game's own time: what moves cannot be judged from one picture.
     tools/turn.sh node tools/strip.mjs <folder> [--only=walk,sprint,stand,turn,land,edge] [--lens=own,low,above] [--lines=sharp|normal|low] [--phone] [--frames=24] [--keep]
   One sheet for each run and lens: <folder>/<run>-<lens>-<lines>.png. --keep: every picture by itself too, f-<run>-<lens>-<frame>.png.
   Runs    walk sprint stand turn land edge (out of it, on to the mown field) into (the other way) knock (he is knocked over) bird (what lives there starts up) wind (he stands on the bank
           and looks over the field) road east north
   Lenses  own: the game's, behind him. low: from beside him, half a metre over the ground, in the wheat itself. above: seven metres over him. inside: behind him, at the height of the ears
   The game stands still (game.held) and is moved on by hand, six sixtieths for every picture: the same strip on every computer. For another lens the picture is drawn once more from
   there, and the tufts are told where it stands (tufts.see, engine/tufts.js). */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, launch, serve, sleep } from './browser.mjs';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v = '1'] = a.slice(2).split('='); return [k, v]; })), out = args.find(a => !a.startsWith('--'));
const lines = opt.lines ?? 'sharp', phone = !!opt.phone, FRAMES = +(opt.frames ?? 24), every = +(opt.every ?? 1), W = phone ? 390 : 1280, H = phone ? 844 : 720;
mkdirSync(out, { recursive: true });
/* A run: where he starts and where the lens looks (0 south, π/2 east), which keys are down from which picture on, and what else happens at one (does). */
const RUNS = {
  walk: { at: [0, 42, -Math.PI / 2], keys: { 0: ['KeyW'] } },
  sprint: { at: [0, 44, -Math.PI / 2], keys: { 0: ['KeyW', 'ShiftLeft'] } },
  stand: { at: [0, 40, -Math.PI / 2], keys: { 0: ['KeyW'], 8: [] } },
  turn: { at: [-4, 40, -Math.PI / 2], keys: { 0: ['KeyW'], 9: ['KeyS'], 18: ['KeyD'] } },
  land: { at: [0, 46, -Math.PI / 2], keys: { 0: ['KeyW'], 6: ['KeyW', 'Space'], 7: ['KeyW'], 14: [] } },
  edge: { at: [8.6, 38.6, Math.PI / 2], keys: { 0: ['KeyW'] } },
  into: { at: [18.6, 38.6, -Math.PI / 2], keys: { 0: ['KeyW'] } },
  east: { at: [-20, 44, Math.PI / 2], keys: { 0: ['KeyW', 'ShiftLeft'] } },
  north: { at: [0, 50, Math.PI], keys: { 0: ['KeyW'] } },
  bird: { at: [0, 48, -Math.PI / 2], keys: { 0: ['KeyW'] }, does: { 2: 'game.place.probe.room.wheat.spook()' } },
  knock: { at: [0, 38, -Math.PI / 2], keys: { 0: ['KeyW'], 6: [] }, does: { 6: 'game.hero.act("hurt", 1.2)' } },
  wind: { at: [40, 56, Math.PI * 1.25], keys: {}, pitch: .02 },
  road: { at: [40, 40, Math.PI], keys: { 0: ['KeyW'] } }
};
const LENS = { own: null, low: (h, yaw) => ({ x: h.x + Math.cos(yaw) * 2.6 - Math.sin(yaw) * .4, y: 1.55, z: h.z - Math.sin(yaw) * 2.6 - Math.cos(yaw) * .4, to: h }), above: (h, yaw) => ({ x: h.x - Math.sin(yaw) * 1.2, y: 7.4, z: h.z - Math.cos(yaw) * 1.2, to: h }), inside: (h, yaw) => ({ x: h.x - Math.sin(yaw) * 2.2 + Math.cos(yaw) * .5, y: 1.5, z: h.z - Math.cos(yaw) * 2.2 - Math.sin(yaw) * .5, to: h }) };
const runs = (opt.only ?? 'walk,sprint,stand,turn,land,edge').split(','), lenses = (opt.lens ?? 'own').split(',');
const site = await serve(), c = await launch({ lines, phone, width: W, height: H }), p = await c.page(site.url + '?fast');
try {
  await p.until('!!window.game && !!game.place', 60000); await p.run('game.begin(), 1'); await sleep(300); await p.run(() => { game.mem.pack = true; return game.travel('k25/plain'); }); await sleep(800); await p.run(() => { game.warp(40, 55, Math.PI, .1); return 1; }); await sleep(2500);
  await p.run(() => { document.getElementById('ui').style.visibility = 'hidden'; game.stage.cut(); game.frame(null); return 1; });
  console.log('picture', await p.run('game.view.width + "x" + game.view.height + " " + game.pace.step'));
  for (const name of runs) for (const lens of lenses) {
    const r = RUNS[name], files = []; let down = [];
    await p.run((x, z, yaw, cam, pitch) => { game.held = false; game.input.clear?.(); game.warp(x, z, yaw, pitch); if (cam !== null) game.camera.yaw = cam; game.glide = 1; return 1; }, r.at[0], r.at[1], r.at[2], r.cam ?? null, r.pitch ?? .16); await sleep(500);
    await p.run(() => { game.held = true; game.place.probe.room.wheat.field.calm(); game.step(1 / 60, 40); return 1; });   /* all of it stands upright, and whoever came running has arrived */
    for (let f = 0; f < FRAMES; f++) {
      if (r.does?.[f]) await p.run(r.does[f] + ', 1'); const keys = r.keys[f]; if (keys) { for (const k of down) if (!keys.includes(k)) await p.up(k); for (const k of keys) if (!down.includes(k)) await p.down(k); down = keys; }
      await p.run((lens, yaw) => {
        game.step(1 / 60, 6);
        if (lens) { const h = game.hero, L = eval(`(${lens})`)({ x: h.x, y: h.y, z: h.z }, yaw), v = game.view, dx = L.to.x - L.x, dy = L.to.y + .9 - L.y, dz = L.to.z - L.z; v.aim(L.x, L.y, L.z, Math.atan2(dx, dz), Math.atan2(-dy, Math.hypot(dx, dz))); game.place.probe.room.wheat.see(v.camera); v.draw(game.place.scene); }
        return 1;
      }, LENS[lens] ? String(LENS[lens]) : null, r.cam ?? r.at[2]);
      if (f % every === 0) { const file = `${out}/${opt.keep ? 'f-' : '.'}${name}-${lens}-${String(f).padStart(2, '0')}.png`; await p.shot(file); files.push(file); }
    }
    for (const k of down) await p.up(k);
    await p.run(() => { game.held = false; return 1; });
    const sheet = `${out}/${name}-${lens}-${lines}${phone ? '-phone' : ''}.png`;
    console.log(execFileSync('python3', ['-I', join(ROOT, 'tools/sheet.py'), sheet, ...files, `--cols=${opt.cols ?? (phone ? 8 : 4)}`, `--width=${opt.width ?? (phone ? 195 : 640)}`]).toString().trim());
    if (!opt.keep) execFileSync('rm', files);
  }
  if (p.logs.length) console.log(p.logs.slice(0, 10).join('\n'));
} catch (e) { console.log(String(e.stack ?? e).slice(0, 1500), p.logs.slice(0, 10).join('\n')); } await c.close(); await site.close(); process.exit(0);

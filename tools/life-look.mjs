/* NOT TO BE COMMITTED. Pictures of the people who work: one page, one view after the other.
     tools/turn.sh node tools/life-look.mjs <folder> name:x,z,yaw,pitch[;when=id/pose/k0/k1][;after=now|walk][;secs=2][;y=9][;alone][;nolife] … */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, serve, sleep } from './browser.mjs';
const [folder, ...views] = process.argv.slice(2), DEG = Math.PI / 180;
await mkdir(folder, { recursive: true });
const site = await serve(), chrome = await launch({ width: 1280, height: 720, phone: false, lines: 'normal' });
const info = () => { const { render, memory } = game.view.renderer.info, f = game.place.probe.room.folk; return { calls: render.calls, triangles: render.triangles, textures: memory.textures, folk: f.map(x => [x.id, x.job.pose, +x.actor.x.toFixed(1), +x.actor.z.toFixed(1)].join(' ')).join(' | ') }; };
const p = await chrome.page(site.url);
try {
  await p.until('window.game && document.fonts.ready.then(() => true)');
  await p.run(`document.getElementById('ui').style.visibility = 'hidden'`);
  await p.run('game.begin()'); await p.run(() => { void game.travel('k25/mountain'); }); await p.until(`game.mode !== 'travel'`, 60000); await sleep(400);
  await p.run(() => { game.place.probe.room.folk.heed = false; });
  for (const v of views) {
    const [head, ...rest] = v.split(';'), [name, spec] = head.split(':'), [x, z, yaw, pitch = 9] = spec.split(',').map(Number), o = Object.fromEntries(rest.map(r => r.split('=')));
    if (o.after) await p.run(now => { const r = game.place.probe.room; r.bridge?.put?.('aaadddbbbbbcc'); r.bridge?.open?.(true); r.folk.after(true, { now }); }, o.after === 'now');
    if ('before' in o) await p.run(() => { game.place.probe.room.folk.after(false, { now: true }); });
    if ('heed' in o) await p.run(on => { game.place.probe.room.folk.heed = on; }, o.heed === '1');
    await p.run((x, z, yaw, pitch, y) => y === null ? game.warp(x, z, yaw, pitch) : game.warp(x, z, yaw, pitch, y), x, z, yaw * DEG, pitch * DEG, o.y ? Number(o.y) : null);
    await p.run(alone => { window.__alone = alone; const b = game.motor.body; let root = game.place.scene; while (root.parent) root = root.parent; root.traverse(q => { if (q.userData.__hid) { q.visible = true; q.userData.__hid = false; } }); }, 'alone' in o);
    await sleep(Number(o.secs ?? 1.6) * 1000);
    if (o.when) { const [id, pose, a = 0, b = 1] = o.when.split('/'); await p.until(`(() => { const j = game.place.probe.room.folk.find(f => f.id === '${id}').job; return j.pose === '${pose}' && j.k >= ${a} && j.k <= ${b}; })()`, 45000).catch(() => console.log(name, 'never came to', o.when)); }
    await p.shot(join(folder, name + '.png'));
    console.log(name, JSON.stringify(await p.run(info)));
  }
} finally { if (p.logs.length) console.log([...new Set(p.logs)].slice(0, 12).join('\n')); await p.close(); await chrome.close(); await site.close(); }

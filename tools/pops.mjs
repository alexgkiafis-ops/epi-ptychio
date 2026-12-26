/* Does anything spring up before his eyes while he walks? (The user, 26/12/2026: «Im walking around and I see little stuff keep spawning … doesnt feel nice like the first world».)
   He is led through a place, and every few metres the picture is taken as the game draws it and with all that is really there. What is missing now is what will spring up a few steps later.
     tools/turn.sh node tools/pops.mjs <folder> k25/plain [k25/coast …]       the ways of WAYS below, looking ahead, half left behind and half right behind
   Options  --reach=1.6  as a weak computer sees it (2.5: a strong one; default 1.6)    --lines=sharp | normal | low    --step=6  metres between two standpoints    --least=14  so many dots together count
            --way=x,z[,y]/x,z[,y]/…  another way    --mem='{…}'  what the place remembers    --root=<folder>  another copy of the game
   It prints every thing that is missing somewhere: how large it is there, in dots, from how far away, where it stands and what it is made of; the largest first. Both pictures show
   the same moment. <folder> gets a sheet of the worst views, as they are and as they should be, what is missing in a red frame.
   It ends with 1 if anything is missing that is larger than --most=60 dots. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROAD, bend } from '../src/courses/k25/town/plan.js';
import { BOARD, CHANNEL, DECK, LEVEL, SLIDE, WAY, here } from '../src/courses/k25/land/far/mill.js';
import { ROOT, launch, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [, k, v] = a.match(/^--([^=]+)=?([^]*)$/); return [k, v]; })), [folder, ...places] = args.filter(a => !a.startsWith('--'));
if (!folder || !places.length) { console.log('node tools/pops.mjs <folder> <place>… [--reach=1.6] [--lines=sharp] [--step=6] [--least=14] [--way=x,z/…]'); process.exit(1); }
const root = resolve(opt.root ?? ROOT), { serve } = await import(pathToFileURL(join(root, 'tools/browser.mjs'))), REACH = +(opt.reach ?? 1.6), STEP = +(opt.step ?? 6), LEAST = +(opt.least ?? 14), MOST = +(opt.most ?? 60);
/* Where one really walks. In the metres of each place. */
const street = (z, y) => [-58, -48, -36, -24, -12, 12, 24, 36, 48, 58].map(x => [x, z + bend(x), y]);
const WAYS = {
  'k25/town': [ROAD, [[0, 24], [0, 13], [0, 4], [-10, 4], [0, 4], [17, 4]], street(22, 3), street(8, 8.5),
    [[0, 22, 3], [0, 10.3, 8.5], [0, 6, 8.5], [0, -3.1, 14], [0, -18, 14]],
    [[-21, -6, 14], [21, -6, 14]], ...[-1, 1].map(s => [[17 * s, -6, 14], [17 * s, -23, 14], [17 * s, -30, 15.3], [17 * s, -44, 15.3]]),
    /* The clock fills the middle of the first street. Two ramps occupy the next two. */
    ...[-1, 1].flatMap(s => [
      [[66 * s, 30, 3], [66 * s, 2.4, 3], [66 * s, -8.6, 8.5], [66 * s, -11, 8.5], [66 * s, -22, 14], [66 * s, -29.5, 15.3], [66 * s, -70, 15.3]],
      ...[-32, -44, -56].map(z => [[56 * s, z, 15.3], [(z === -32 ? 16 : 4) * s, z, 15.3]])]),
    [[-56, -70, 15.3], [56, -70, 15.3]],
    [[-7.6, -19.65, 14], [7.6, -19.65, 24.3], [8.9, -16.9, 24.3], [-7.6, -16.9, 30.65], [-8.88, -19.65, 30.65], [7.6, -19.65, 37], [-5, -17, 37]]],
  'k25/wheel': [WAY, [[...here(BOARD, 14), DECK], [...here(BOARD, 2), DECK]],
    [[-35, 38], [28, 32], [64, 23], [100, 18]], [[-46, -35], [0, -38], [50, -32], [88, -24]],
    CHANNEL.map(([x, z, y = LEVEL]) => [x, z, y]), SLIDE],
  'k25/plain': [[[40, 62], [40, 24], [40, 11], [20, 11], [-10, 10.5], [-40, 11], [-70, 10.5], [-92, 8]], [[36, 54], [20, 58], [-18, 57.5], [-62, 57.5], [-94, 57]], [[44, 4], [30, -8], [14, -24], [-20, -24], [-62, -20], [-78, -30]], [[60, 16], [58, -20], [34, -28]]],
  'k25/coast': [[[84, 0], [60, 0], [38, 0], [15, 0], [6, -20], [6, -44]], [[15, 0], [-10, 0], [-40, 0], [-60, 0]], [[12, 6], [10, 30], [20, 36]]],
  yard: [[[0, 12], [0, -6], [18, -4], [26, 2]], [[0, 0], [-18, 0]]]
};
const MEM = { 'k25/coast': { seen: true, hill: 'told', heard: true, met: true, pier: true, letters: true, walked: 6, hands: 4, lamp: true, called: true, wish: true, told: true, bridge: true, sheet: true, rails: { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 } }, 'k25/plain': { met: true } };
await mkdir(folder, { recursive: true });

const PAGE = async () => {
  const THREE = await import('/@id/three'), { detail } = await import('/src/engine/pace.js'), ray = new THREE.Raycaster();
  /* A walk across town takes over 600 triples. Reuse the three pictures and the mask
     or Chrome can run out of memory before it collects the old ones. */
  const buffers = [], pixels = (i, n) => buffers[i]?.length === n ? buffers[i] : buffers[i] = new Uint8Array(n);
  const grab = i => { const gl = game.view.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = pixels(i, w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return { w, h, b }; };
  const off = (p, q, i) => Math.abs(p.b[i] - q.b[i]) + Math.abs(p.b[i + 1] - q.b[i + 1]) + Math.abs(p.b[i + 2] - q.b[i + 2]);
  const canvas = p => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const g = c.getContext('2d'), d = g.createImageData(p.w, p.h), row = p.w * 4; for (let y = 0; y < p.h; y++) d.data.set(p.b.subarray((p.h - 1 - y) * row, (p.h - y) * row), y * row); g.putImageData(d, 0, 0); return c; };
  /** The same moment, seen so far. Many places look only a few times a second at what is near, so they are asked for another moment first and then for this one again: nothing has moved, and everything has been decided anew. */
  const turn = yaw => { game.camera.yaw = yaw; game.camera.pitch = .08; game.camera.idle = 0; }, see = (reach, i) => {
    detail.reach = reach; for (const t of [game.time + 999.4, game.time, game.time + 999.4, game.time]) game.place.update?.(0, t, game.hero); game.place.preview?.(game.hero); game.view.draw(game.place.scene); if (i !== undefined) return grab(i);
  };
  window.pops = {
    at(q) {
      /* The horses and their keeper follow the wall clock even with the game held.
         Give the three pictures the very same instant, then let the clock run again. */
      const now = Date.now, t = now(); Date.now = () => t;
      try { return this.compare(q); } finally { Date.now = now; }
    },
    compare({ x, z, y, tray, yaw, reach, least }) {
      game.held = true; game.stage.cut(); game.frame(null); game.input.clear?.();
      /* Find the tray nearest this angle afresh on every turn of the camera. */
      if (tray !== undefined) {
        const d = b => Math.cos(b.a - tray);
        ({ x, y, z } = game.place.probe.ride.buckets.reduce((a, b) => d(a) > d(b) ? a : b));
      }
      game.warp(x, z, yaw, .08, y); game.glide = 1; turn(yaw); game.step(1 / 30, 12);
      const is = see(reach, 0), all = see(1e3, 1), again = see(reach, 2), { w, h } = is, mask = pixels(3, w * h);
      for (let i = 0, j = 0; j < w * h; j++, i += 4) mask[j] = off(is, all, i) > 90 && off(again, all, i) > 90 ? 1 : 0;
      const found = [], stack = [];
      for (let s = 0; s < w * h; s++) if (mask[s] === 1) {
        let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0; stack.push(s); mask[s] = 2; const some = [];
        while (stack.length) { const j = stack.pop(), px = j % w, py = j / w | 0; n++; sx += px; sy += py; if (some.length < 400) some.push(j); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
          for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const qx = px + a, qy = py + b, q = qy * w + qx; if (qx >= 0 && qy >= 0 && qx < w && qy < h && mask[q] === 1) { mask[q] = 2; stack.push(q); } } }
        if (n < least) continue;
        found.push({ n, x0, x1, y0, y1, some });
      }
      found.sort((a, b) => b.n - a.n); if (found.length) see(1e3);
      /* What is it? With all of it there, a ray through a dot of it from the lens */
      for (const f of found.slice(0, 24)) {
        const votes = new Map();
        for (let k = 0; k < 5; k++) { const j = f.some[Math.floor((k + .5) / 5 * f.some.length)]; ray.setFromCamera(new THREE.Vector2(((j % w) + .5) / w * 2 - 1, ((j / w | 0) + .5) / h * 2 - 1), game.view.camera);
          const hit = ray.intersectObjects(game.place.scene.children, true).find(o => { for (let p = o.object; p; p = p.parent) if (!p.visible) return false; return o.distance > 1 && !o.object.material?.colorWrite === false || o.object.material?.visible !== false && o.distance > 1; }); if (!hit) continue;
          const names = []; for (let p = hit.object; p && p.type !== 'Scene'; p = p.parent) if (p.name) names.push(p.name); const key = names.slice(0, 2).join(' < ') || hit.object.type; const v = votes.get(key) ?? { n: 0, d: hit.distance, p: hit.point }; v.n++; votes.set(key, v); }
        const [name, v] = [...votes].sort((a, b) => b[1].n - a[1].n)[0] ?? ['?', { d: 0, p: { x: 0, y: 0, z: 0 } }]; Object.assign(f, { name, far: v.d, at: [v.p.x, v.p.y, v.p.z] });
      }
      /* The far country has a finer pattern on its ground the further one sees. That is decided once and not while he walks (land/country.js). Only its wires come and go */
      detail.reach = reach;
      const out = found.map(({ some, ...f }) => f).filter(f => f.at && (!/country$/.test(f.name) || /far lines/.test(f.name))); this.last = { is, all, out }; return { x, z, w, h, found: out.slice(0, 14), more: Math.max(0, out.length - 14), sum: out.reduce((a, f) => a + f.n, 0) };
    },
    /** The last view, as it is and as it should be, side by side, with a red frame round what is missing. */
    picture() {
      const { is, all, out } = this.last, c = document.createElement('canvas'); c.width = is.w * 2 + 4; c.height = is.h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas(is), 0, 0); g.drawImage(canvas(all), is.w + 4, 0); g.strokeStyle = '#f00';
      for (const f of out.slice(0, 14)) for (const s of [0, is.w + 4]) g.strokeRect(s + f.x0 - 2.5, is.h - f.y1 - 3.5, f.x1 - f.x0 + 5, f.y1 - f.y0 + 5); return c.toDataURL('image/png');
    }
  };
};

/* At 1280 × 720 the integer scale of the game gives 720 lines even for normal.
   Use the actual 540-line picture for that test. Keep the larger one for sharp. */
const site = await serve(), chrome = await launch({ lines: opt.lines ?? 'sharp', reach: REACH, ...opt.lines === 'normal' && { width: 960, height: 540 } }), p = await chrome.page(`${site.url}?fast`);
let bad = 0;
try {
  await p.until('!!window.game && !!game.place', 60000); await p.run(`(${PAGE})()`); await p.run('game.begin(), 1'); await sleep(400); await p.run('game.mem.pack = true, 1');
  for (const place of places) {
    const mem = opt.mem ? JSON.parse(opt.mem) : MEM[place];
    if (place !== 'yard') await p.run(async (place, mem) => { game.held = false; await game.travel(place); if (mem) { Object.assign(game.mem, mem); await game.travel(place.split('/')[0]); await game.travel(place); } }, place, mem ?? null);
    await sleep(1200); await p.run(() => { document.getElementById('ui').style.visibility = 'hidden'; return 1; });
    const ways = opt.way ? [opt.way.split('/').map(q => q.split(',').map(Number))] : WAYS[place], things = new Map(), views = []; if (!ways) { console.log(`${place}: no way through it is known here (WAYS, or --way=)`); continue; }
    const points = ways.flatMap(way => way.slice(1).flatMap(([x, z, y], i) => { const [a, b, h] = way[i], l = Math.hypot(x - a, z - b), n = Math.max(1, Math.round(l / STEP)); return Array.from({ length: n }, (_, k) => ({ x: a + (x - a) * k / n, z: b + (z - b) * k / n, y: y === undefined ? undefined : h + (y - h) * k / n, yaw: Math.atan2(x - a, z - b) })); }));
    if (!opt.way && place === 'k25/wheel') for (const tray of [.7, 1.4, 2.1, 2.8]) points.push({ tray, yaw: 0 });
    let size = '';
    for (const q of points) for (const turn of [0, 2.1, -2.1]) {
      const v = { ...q, yaw: q.yaw + turn }, r = await p.run(o => pops.at(o), { ...v, reach: REACH, least: LEAST }); v.x = r.x; v.z = r.z; size = `${r.w} × ${r.h}`; views.push({ ...v, sum: r.sum });
      for (const f of r.found) { const key = `${f.name} ${f.at.map(n => Math.round(n / 1.5)).join(' ')}`, t = things.get(key); if (!t || f.n > t.n) things.set(key, { ...f, from: v, times: (t?.times ?? 0) + 1 }); else t.times++; }
      if (r.sum > 0) { views.at(-1).png = r.sum; const worst = views.filter(v => v.url).sort((a, b) => a.sum - b.sum); if (worst.length < 8 || r.sum > worst[0].sum) { views.at(-1).url = await p.run('pops.picture()'); if (worst.length >= 8) delete worst[0].url; } }
    }
    const list = [...things.values()].sort((a, b) => b.n - a.n), large = list.filter(f => f.n > MOST);
    console.log(`\n${place}, picture ${size}, reach ${REACH}: ${points.length} standpoints, ${views.length} views. In ${views.filter(v => v.sum).length} of them something is missing. ${list.length} things, ${large.length} of them larger than ${MOST} dots`);
    if (list.length) console.log('   dots   wide × high   from    where it stands            seen from          what');
    for (const f of list.slice(0, +(opt.show ?? 40))) console.log(`${String(f.n).padStart(7)}   ${String(f.x1 - f.x0 + 1).padStart(4)} × ${String(f.y1 - f.y0 + 1).padEnd(4)} ${f.far.toFixed(0).padStart(5)} m   ${f.at.map(n => n.toFixed(1)).join(', ').padEnd(24)}   ${`${f.from.x.toFixed(0)}, ${f.from.z.toFixed(0)}`.padEnd(16)}   ${f.name}${f.times > 1 ? `   (${f.times} times)` : ''}`);
    for (const [i, v] of views.filter(v => v.url).sort((a, b) => b.sum - a.sum).entries()) await writeFile(join(folder, `${place.replace('/', '-')}-${i + 1}.png`), Buffer.from(v.url.split(',')[1], 'base64'));
    if (large.length) bad = 1;
  }
} catch (e) { console.error(String(e.stack ?? e).slice(0, 800)); bad = 2; }
await chrome.close(); await site.close(); process.exit(bad);

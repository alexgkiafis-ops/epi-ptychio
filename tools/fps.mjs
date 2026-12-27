/* How fast the game runs on a weak computer: one processor core (two threads) and no graphics card, window 1280×720, 360 lines.
     tools/turn.sh --alone node tools/fps.mjs                 every place of tools/fps.list.mjs (npm run fps)
     … node tools/fps.mjs yard k25/plain                      only these. Any folder of a course is a place, on the list of the game or not
     … node tools/fps.mjs k25/coast --at=83,2,270,6,17        one point: x, z, yaw and pitch in degrees, y of the ground (0 if missing). Several: --at=…/…
     … node tools/fps.mjs --reads                             twenty seconds reading on a bench and at his desk, then twelve turns with the world moving and twelve with it still. Give k25/town or k25 for just one
     … node tools/fps.mjs --look k25/plain                    walks over the whole place, looks in twelve directions, and prints the heaviest standpoints
     … node tools/fps.mjs --parts k25/plain --at=…            what each thing in that picture costs: it is taken away and the picture measured again
     … node tools/fps.mjs --move k25/coast                    real time: the first seconds there, looking once all the way round, the next places being made ready, the step or the ride into them. A frame is felt if it is over 50 ms
                                                              and half as long again as the usual one. --profile: which code was at work in those
     … node tools/fps.mjs k25/coast --beside --at=…           with the places behind its passages made ready first, and the passages left in place: near one of them the next place is drawn as well
                                                              (docs/engine.md, «Περάσματα»). Stand where no passage is, or he is taken over
   Options  --reach=1…2.5  how far one sees: 1.6 as everybody, 2.5 as in a sharp picture, which it then is (--lines=normal | low: not)    --root=<folder>  another copy of the game (one with src and node_modules), to compare    --rounds=5 --frames=16  how often
            --gpu  this computer's own graphics card    --all  everything in the country is lit    --mem='{"entered":true}'  what the place remembers, for one that is heavier later on. For several places: --mem='{"k25/coast":{"bridge":true},"k25/plain":{…}}'

   ms      one frame, from the first line of code until it is really painted: the median, and the worst of all. Below 16.7 there is room for 60 fps
   code    the part of it that is our own code and the orders to the card. The rest is painting
   × yard  the same in multiples of the ruler. The yard stands open in a second tab and is measured before and after every single standpoint, so
           this number holds even when the computer is busy, warm or on battery. The yard is known to be fast enough
   MB      all pictures of the place on the graphics card, with their smaller copies
   What runs in the page is written here and not taken from the game, so that an older copy can be measured in the same way. */
import { readFile } from 'node:fs/promises';
import { cpus, loadavg } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, launch, sleep } from './browser.mjs';
import { RULER, VIEWS, WAYS } from './fps.list.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [, k, v] = a.match(/^--([^=]+)=?([^]*)$/); return [k, v]; }));
const reach = Number(opt.reach ?? 1.6), LINES = opt.lines ?? (reach > 1.6 ? 'sharp' : 'low');   /* 1.6 in 360 lines is what a weak computer has: «Πρόχειρη» (src/engine/pace.js) */
if (!(reach >= 1 && reach <= 2.5)) throw new Error('--reach must be between 1 and 2.5');
const words = args.filter(a => !a.startsWith('--') && a !== 'gpu'), gpu = 'gpu' in opt || args.includes('gpu'), root = resolve(opt.root ?? ROOT), ROUNDS = +(opt.rounds ?? 5), FRAMES = +(opt.frames ?? 16);
const { serve } = await import(pathToFileURL(join(root, 'tools/browser.mjs')));

/* ---------- In the page ---------- */
const PAGE = () => {
  const deg = Math.PI / 180, one = new Uint8Array(4), median = l => [...l].sort((a, b) => a - b)[l.length >> 1];
  const t = window.fps = {
    /** Nothing goes on by itself any more, and nobody is taken away while he is only being measured. */
    hold() { game.held = true; const p = game.place; t.kept ??= { p, passages: p.passages, exit: p.exit }; if (!t.beside) p.passages = []; p.exit = null; },
    free() { const { p, passages, exit } = t.kept ?? {}; if (p) { p.passages = passages; p.exit = exit; } t.kept = null; game.held = false; },
    stand(v) { game.stage.cut(); game.input.clear?.(); game.warp(v.x, v.z, v.yaw * deg, (v.pitch ?? 6) * deg, v.y ?? 0); game.glide = 1; },
    frame() {
      const gl = game.view.renderer.getContext(), a = performance.now();
      game.step(1 / 60);
      const b = performance.now();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      return [performance.now() - a, b - a];
    },
    /** v: null: where he is. */
    measure(v, frames) {
      t.hold(); if (v) t.stand(v);
      for (let i = 0; i < 3; i++) t.frame();
      const list = Array.from({ length: frames }, t.frame), { calls, triangles } = game.view.renderer.info.render;
      return { ms: list.map(l => l[0]), code: median(list.map(l => l[1])), calls, triangles };
    },
    /** Every picture that hangs on the scene, in MB of the card. */
    pictures() {
      const all = new Set(), look = v => { if (v?.isTexture) all.add(v); else if (Array.isArray(v)) v.forEach(look); };
      game.place.scene.traverse(o => { for (const m of [o.material].flat()) if (m) { Object.values(m).forEach(look); for (const u of Object.values(m.uniforms ?? {})) look(u?.value); } });
      const list = [...all].map(x => { const i = x.image ?? {}, w = i.width ?? 0, h = i.height ?? 0; return { name: x.name || '?', w, h, mb: w * h * (x.format === 1028 ? 1 : 4) * (x.generateMipmaps || x.mipmaps?.length > 1 ? 4 / 3 : 1) / 2 ** 20 }; }).sort((a, b) => b.mb - a.mb);
      return { mb: list.reduce((s, x) => s + x.mb, 0), n: list.length, big: list.slice(0, 6) };
    },
    /** Every spot he can get to, at least `gap` metres apart and not over 110 of them. He starts where one arrives and at everything one can press, and goes no further than 40 m from those. */
    async ground(gap) {
      const { body, floorAt, move } = await import('/src/engine/physics.js'), w = game.place.world, G = 2, seen = new Map(), key = b => `${Math.round(b.x / G)},${Math.round(b.z / G)},${Math.round(b.y / 2)}`, queue = [], out = [], near = [game.hero, ...game.spots.map(s => s.who ?? s)].map(({ x, z }) => ({ x, z })), lost = b => b.y < (w.floor ?? 0) - 1 || !near.some(n => Math.hypot(n.x - b.x, n.z - b.z) < 40);
      const ways = [...(t.kept?.passages ?? []), t.kept?.exit].filter(Boolean), leaves = b => ways.some(p => p.w === undefined ? Math.hypot(b.x - p.x, b.z - p.z) < p.r + 1 : Math.abs(b.x - p.x) < p.w / 2 + 1 && Math.abs(b.z - p.z) < p.d / 2 + 1);
      const go = (x, y, z, dx, dz) => { const b = body(x, y, z); b.vx = dx * 4.6; b.vz = dz * 4.6; for (let i = 0; i < 26; i++) { if (dx || dz) { b.vx = dx * 4.6; b.vz = dz * 4.6; } move(w, b, 1 / 60, 22); } b.vx = b.vz = 0; for (let i = 0; i < 40 && !b.grounded; i++) move(w, b, 1 / 60, 22); return b; };
      const add = b => { const k = key(b); if (seen.has(k) || lost(b) || leaves(b) || !b.grounded) return; const p = { x: b.x, y: b.y, z: b.z }; seen.set(k, p); queue.push(p); };
      const h = game.hero; add(go(h.x, h.y, h.z, 0, 0));
      for (const s of game.spots) { const at = s.who ?? s; if (Number.isFinite(at.x) && Number.isFinite(at.z)) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(go(at.x + x * 1.3, (at.y ?? floorAt(w, at.x + x * 1.3, at.z + z * 1.3, .3, 1.5)) + .3, at.z + z * 1.3, 0, 0)); }
      while (queue.length && seen.size < 9000) { const p = queue.shift(); for (let i = 0; i < 8; i++) add(go(p.x, p.y + .02, p.z, Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4))); }
      do { out.length = 0; for (const p of seen.values()) if (!out.some(q => Math.hypot(p.x - q.x, p.z - q.z) < gap && Math.abs(p.y - q.y) < 3)) out.push(p); gap *= 1.15; } while (out.length > 110);
      return { reached: seen.size, out: out.map(p => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(2), z: +p.z.toFixed(1) })) };
    },
    /** One picture in each direction from each of these points. */
    around(points, n = 12) {
      t.hold();
      const out = [];
      for (const p of points) for (let i = 0; i < n; i++) { const v = { ...p, yaw: i * 360 / n, pitch: 6 }; t.stand(v); const ms = Math.min(t.frame()[0], t.frame()[0]), { calls, triangles } = game.view.renderer.info.render; out.push({ ...v, ms, calls, triangles }); }
      return out;
    },
    /** Without each thing in turn. */
    without(v, from, count, frames) {
      t.hold(); if (from === 0) { t.stand(v); t.things = []; t.frame();
        const seen = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }, f = new (Object.getPrototypeOf(Object.getPrototypeOf(game.place.scene)).constructor)();
        game.place.scene.traverse(o => { if (o.geometry && o.material && seen(o)) { let path = [], p = o; for (; p && p !== game.place.scene; p = p.parent) if (p.name) path.push(p.name); const g = o.geometry; t.things.push({ o, name: path.reverse().join(' / ') || o.type, material: [o.material].flat().map(m => m.name || m.type).join('+'), triangles: Math.round((g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1) }); } }); }
      const some = t.things.slice(from, from + count), run = () => Array.from({ length: frames }, () => t.frame()[0]), out = [];
      for (const x of some) { const a = median(run()), mask = x.o.layers.mask, before = game.view.renderer.info.render.calls; x.o.layers.mask = 0; t.frame(); const b = median(run()), drawn = game.view.renderer.info.render.calls < before; x.o.layers.mask = mask; t.frame(); const c = median(run()); if (drawn) out.push({ name: x.name, material: x.material, triangles: x.triangles, at: [x.o.geometry.boundingSphere?.center.x, x.o.geometry.boundingSphere?.center.z].map(n => Math.round(n)), ms: (a + c) / 2 - b, all: a }); }
      return { out, more: from + count < t.things.length };
    },
    /** Real time: every frame the browser really shows, as [when, ms since the last]. */
    watch() {
      const seen = t.seen = []; let last = performance.now(); t.on = true;
      requestAnimationFrame(function look() { if (!t.on) return; const now = performance.now(); seen.push([now, now - last]); last = now; requestAnimationFrame(look); });
    },
    /** So many seconds, and he looks once all the way round, as whoever has just arrived does. */
    async round(secs) { const from = performance.now(); let last = from; for (let now = from; now - from < secs * 1000;) { await new Promise(requestAnimationFrame); now = performance.now(); if (!game.stage.holds) game.input.turnX += (now - last) / 1000 / secs * Math.PI * 2; last = now; } },
    mark() { const from = performance.now(); (function fpsMark() { while (performance.now() - from < 12); })(); return from; }
  };
};

/* ---------- Out here ---------- */
const median = l => [...l].sort((a, b) => a - b)[l.length >> 1], pad = (v, n) => String(v).padStart(n), read = f => readFile(f, 'utf8').then(s => s.trim()).catch(() => '');
const power = { Discharging: 'on battery', Charging: 'plugged in', Full: 'plugged in', 'Not charging': 'plugged in' }[await read('/sys/class/power_supply/BAT0/status')] ?? 'power unknown';
console.log(`${cpus()[0].model}, ${power}, load ${loadavg()[0].toFixed(1)}. ${gpu ? 'Graphics card' : 'One core, no graphics card'}, window 1280×720.${opt.root ? ` The copy in ${root}` : ''}\n`);
const site = await serve({ built: 'reads' in opt }), chrome = await launch({ reach, gpu, cores: gpu ? null : opt.cores ?? '0,1', memory: '3G' });

/** A tab of its own, in that place. The yard is only waited for: nobody travels there. */
async function open(place, { still = true } = {}) {
  const page = await chrome.page(`${site.url}?fast`);
  await page.until('!!window.game && !!game.place', 120000);
  await page.run(`(${PAGE})()`);
  if ('all' in opt) await page.run(() => { try { game.shared.lit = Object.fromEntries(['lighthouse', 'tolls', 'train', 'mills', 'cable', 'lights', 'tower'].map(k => [k, true])); } catch { /* the yard has none */ } });
  if (opt.mem && place !== 'yard') await remember(page, place);
  await page.run(async (place, lines) => { game.settings.lines = lines; game.pace.reset(lines); game.begin(); await new Promise(r => setTimeout(r, 300)); if (place !== 'yard' && !await game.travel(place)) throw new Error(`Nobody arrives in ${place}`); }, place, LINES);
  if ('beside' in opt && place !== 'yard') await page.run(async () => { fps.beside = true; for (const p of game.place.passages ?? []) await Promise.race([game.prepare(p.to), new Promise(r => setTimeout(r, 150000))]); });
  if (still) { await sleep(1500); await page.run('fps.hold(), fps.arrived = { x: game.hero.x, y: game.hero.y, z: game.hero.z, yaw: game.camera.yaw * 180 / Math.PI, pitch: 6 }'); }
  return page;
}
/** --mem: what a place remembers, or several places. */
const remember = (page, place) => page.run(async (place, mem) => { const { save } = await import('/src/game/save.js'), [course] = place.split('/'), each = Object.keys(mem).some(k => k.includes('/')) ? mem : { [place]: mem }; for (const [name, m] of Object.entries(each)) Object.assign(save.course(course).places[name] ??= {}, m); }, place, JSON.parse(opt.mem));
const close = page => page.send('Page.close').catch(() => {});
const points = s => s.split('/').map(p => { const [x, z, yaw = 0, pitch = 6, y = 0] = p.split(',').map(Number); return { name: p, x, z, yaw, pitch, y }; });
const show = v => `{ name: '${v.name ?? ''}', x: ${v.x}, z: ${v.z}, yaw: ${v.yaw}, pitch: ${v.pitch}${v.y ? `, y: ${v.y}` : ''} }`;

/* ---------- What moves ---------- */
/** Runs do() in the page while every frame is written down, and says which of them were felt. */
async function moving(page, name, run, ...a) {
  if ('profile' in opt) { await page.send('Profiler.enable'); await page.send('Profiler.setSamplingInterval', { interval: 500 }); await page.send('Profiler.start'); }
  await sleep(200); const mark = await page.run('fps.watch(), fps.mark()'), said = await page.run(run, ...a), frames = (await page.run('fps.on = false, fps.seen')).slice(2), ms = frames.map(f => f[1]), usual = [...ms].sort((a, b) => a - b)[ms.length >> 2] ?? 0, felt = frames.filter(f => f[1] > 50 && (f[1] > usual * 1.5 || ms.length < 12));
  console.log(`${name.padEnd(46)} ${pad(frames.length, 5)} frames  median ${pad(median(ms).toFixed(0), 3)} ms  worst ${pad(Math.max(...ms).toFixed(0), 4)}  felt ${pad(felt.length, 3)}: ${[...felt].sort((p, q) => q[1] - p[1]).slice(0, 8).map(f => `${f[1].toFixed(0)} at ${((f[0] - mark) / 1000).toFixed(1)} s`).join(', ')}${said ? `  ${said}` : ''}`);
  if (!('profile' in opt)) return;
  const { profile } = await page.send('Profiler.stop'), nodes = new Map(profile.nodes.map(n => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let at = profile.startTime / 1000; const samples = profile.samples.map((id, i) => [at += profile.timeDeltas[i] / 1000, id, profile.timeDeltas[i] / 1000]), zero = samples.find(x => { for (let n = x[1]; n; n = up.get(n)) if (nodes.get(n).callFrame.functionName === 'fpsMark') return true; return false; })[0] - mark;
  const total = new Map(), own = new Map(), label = n => { const { functionName: f, url, lineNumber: l } = n.callFrame; return `${f || '(no name)'} ${url.replace(/^.*?\/(src|node_modules)\//, '').replace(/\?.*/, '')}:${l + 1}`; }, plus = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
  for (const [t, id, d] of samples) { const p = t - zero; if (!felt.some(f => p <= f[0] && p >= f[0] - f[1])) continue; plus(own, label(nodes.get(id)), d); const met = new Set(); for (let n = id; n; n = up.get(n)) { const l = label(nodes.get(n)); if (!met.has(l)) { met.add(l); plus(total, l, d); } } }
  for (const [what, m] of [['with all it calls', total], ['itself', own]]) console.log(`   in the felt frames, ms, ${what}:\n${[...m].sort((p, q) => q[1] - p[1]).slice(0, 26).map(([k, v]) => `     ${pad(v.toFixed(0), 6)}  ${k}`).join('\n')}`);
}
/** Arriving, walking on the spot while the next place is made ready, and the step or the ride into it. */
async function moves(place) {
  const wait = `(s => new Promise(r => setTimeout(r, s * 1000)))`, ways = WAYS[place] ?? [];
  const page = await open('yard', { still: false });
  if (opt.mem && place !== 'yard') await remember(page, place);
  if (place !== 'yard') await moving(page, `${place}: the first 8 seconds`, `(async () => { if (!await game.travel('${place}')) throw new Error('not there'); fps.seen.length = 0; await fps.round(8); })()`);
  await page.run(`(async () => { game.stage.cut(); game.frame(null); await ${wait}(6); })()`);
  await moving(page, `${place}: standing there`, `${wait}(5)`);
  for (const { to, ride } of ways) {
    if (await page.run('game.name') !== place) await page.run(`(async () => { await game.travel('${place}'); await ${wait}(3); game.stage.cut(); })()`);
    if (ride) { await moving(page, `${place}: ${ride} to ${to}`, `(async () => { game.stage.cut(); const ride = (await import('/src/courses/k25/land/ride.js')).createRide(game); return await ride('${ride}') ? 'there' : 'NOT there: ' + game.name; })()`); continue; }
    await moving(page, `${place}: ${to} is made ready`, `(async () => { const t = performance.now(), ok = await game.prepare('${to}'); return (ok ? '' : 'FAILED ') + 'ready after ' + ((performance.now() - t) / 1000).toFixed(1) + ' s'; })()`);
    await moving(page, `${place}: over into ${to}, 6 seconds`, `(async () => { const p = (game.place.passages ?? []).find(p => p.to === '${to}'); if (p) game.warp(p.x, p.z, game.camera.yaw, undefined, game.hero.y); else await game.travel('${to}', { seamless: true }); await fps.round(6); return game.name; })()`);
  }
  if (page.logs.some(l => l.startsWith('error'))) console.log(page.logs.filter(l => l.startsWith('error')).slice(0, 3).join('\n'));
  await close(page);
}

const HEAD = `${'place'.padEnd(13)} × yard     ms  worst   code  objects  triangles     MB  standpoint`;
/** Each standpoint between two looks at the yard, and that several times. */
async function table(yard, page, place, views) {
  const rows = views.map(v => ({ v, ms: [], by: [], code: [] }));
  let before = median((await yard.run((v, n) => fps.measure(v, n), RULER, FRAMES)).ms);
  for (let r = 0; r < ROUNDS; r++) for (const row of rows) {
    const m = await page.run((v, n) => fps.measure(v, n), row.v, FRAMES), after = median((await yard.run((v, n) => fps.measure(v, n), RULER, FRAMES)).ms);
    row.ms.push(...m.ms); row.code.push(m.code); row.by.push(median(m.ms) / ((before + after) / 2)); row.calls = Math.max(row.calls ?? 0, m.calls); row.triangles = Math.max(row.triangles ?? 0, m.triangles); before = after;
  }
  const { mb } = await page.run('fps.pictures()');
  for (const r of rows) console.log(`${place.padEnd(13)} ${pad(median(r.by).toFixed(2), 6)} ${pad(median(r.ms).toFixed(1), 6)} ${pad(Math.max(...r.ms).toFixed(1), 6)} ${pad(median(r.code).toFixed(1), 6)} ${pad(r.calls, 8)} ${pad(r.triangles, 10)} ${pad(mb.toFixed(1), 6)}  ${r.v.name || 'where one arrives'}`);
  return rows;
}

/* Read the view the player has, with the game's own limit on the cost. The first pictures carry the pages and heat the caches.
   Use the same three pixel readings as the game, since forcing a read after every draw would change the rate we are trying to measure. */
async function reads(place) {
  const town = place === 'k25/town', saved = { game: 'epi-ptychio', version: 2, when: Date.now(), courses: {
    campus: { places: { yard: { pack: true } } }, k25: { book: { card: 1, at: 'exam#time' }, places: { k25: { back: true }, 'k25/coast': { bridge: true } } }
  } };
  const page = await chrome.page(site.url + '?fast', { before: `localStorage.setItem('study-project/progress', ${JSON.stringify(JSON.stringify(saved))});` });
  try {
    await page.until('!!window.game && !!game.place', 60000);
    await page.run(async (place, lines) => {
      Object.defineProperty(document, 'hasFocus', { value: () => true });
      game.settings.lines = lines; game.pace.reset(lines); await game.begin();
      if (!await game.travel(place, { from: 'k25/plain' })) throw Error('did not arrive');
    }, place, LINES);
    if (town) await page.run(() => { game.hero.place(8.44, 4.2, Math.PI, 14); game.spots.find(s => s.id === 'bench-0').do(); });
    await page.until(town ? "game.hero.doing === 'seat'" : "game.hero.doing === 'sat'", 30000);
    await sleep(600); await page.press('KeyB'); await page.run('game.lap.skip()');
    await page.until('game.lap.shown && game.lap.clean', 30000);
    const { fps, cost, share, lines } = await page.run(async () => {
      const draw = game.lap.draw;
      let n = 0;
      game.lap.draw = scene => { n++; draw(scene); };
      const start = performance.now(); await new Promise(ok => setTimeout(ok, 20000));
      const fps = n * 1000 / (performance.now() - start), cost = game.readCost, share = fps * cost / 10;
      game.lap.draw = draw;
      if (!n || !cost) throw Error('no pictures or no measurement');
      return { fps, cost, share, lines: game.view.height };
    });
    /* Each turn is tried twice on the same pair of leaves. Alternate which comes first. Press and release the actual arrow:
       .click() misses the press, which can already save a slow picture. Start the clock in the page, on the click itself. */
    const runs = [[], []];
    for (let i = 0; i < 12; i++) for (const live of [i % 2, 1 - i % 2]) {
      const [x, y] = await page.run(async (live, id) => {
        game.held = !live;
        await new Promise(ok => setTimeout(ok, 220));
        const button = document.querySelector('.held.on').shadowRoot.querySelector(id), r = button.getBoundingClientRect();
        window.turn = new Promise(ok => {
          const missed = setTimeout(() => ok(null), 3000);
          button.addEventListener('click', () => {
            clearTimeout(missed);
            let last = performance.now(); const end = last + 400, frames = [];
            requestAnimationFrame(function tick() {
              const now = performance.now();
              /* Count only the part inside the turn. Otherwise a 400 ms stall would count as no slow frame at all. */
              frames.push(Math.min(end, now) - last);
              if (now >= end) return ok(frames);
              last = now; requestAnimationFrame(tick);
            });
          }, { once: true, capture: true });
        });
        return [r.left + r.width / 2, r.top + r.height / 2];
      }, live, live === i % 2 ? '#next' : '#prev');
      await page.mouse('mousePressed', x, y); await sleep(60); await page.mouse('mouseReleased', x, y);
      const turn = await page.run('window.turn');
      if (!turn) throw Error('missed the arrow');
      runs[live].push(...turn);
    }
    const frames = runs.map(a => a.length), slow = runs.map(a => a.filter(ms => ms > 50).length);
    console.log(`${place}  ${lines} lines  ${fps.toFixed(2)} fps  ${cost.toFixed(1)} ms/picture  ${share.toFixed(1)}% of one core  over 50 ms during turns (still, live)  ${slow[0]}/${frames[0]}, ${slow[1]}/${frames[1]}`);
    if (share > 40 || slow[1] > slow[0]) throw Error('reading exceeded its budget');
  } finally { await close(page); }
}

let failed = 0;
const places = words.length ? words : 'reads' in opt ? ['k25/town', 'k25'] : Object.keys(VIEWS), views = async (page, place) => opt.at ? points(opt.at) : VIEWS[place] ?? [{ name: '', ...await page.run('fps.arrived') }];
try {
  const yard = 'move' in opt || 'reads' in opt ? null : await open('yard');
  if (yard && !('look' in opt) && !('parts' in opt)) console.log(HEAD);
  for (const place of places) {
    let page;
    try {
      if ('reads' in opt) { await reads(place); continue; }
      if ('move' in opt) { await moves(place); continue; }
      page = await open(place);
      if ('look' in opt) {
        const { reached, out } = await page.run(gap => fps.ground(gap), +(opt.look || 7)), found = [];
        console.log(`${place}: ${reached} squares can be reached, ${out.length} points looked around from`);
        for (let i = 0; i < out.length; i += 6) found.push(...await page.run(p => fps.around(p), out.slice(i, i + 6)));
        const by = k => [...found].sort((a, b) => b[k] - a[k]), best = [];
        for (const v of [...by('ms').slice(0, 60), ...by('triangles').slice(0, 10), ...by('calls').slice(0, 6)]) if (!best.some(b => Math.hypot(b.x - v.x, b.z - v.z) < 9 && Math.abs((b.yaw - v.yaw + 540) % 360 - 180) < 50)) best.push(v);
        console.log(HEAD);
        await table(yard, page, place, best.slice(0, 14).map(v => ({ ...v, name: show(v) })));
      } else if ('parts' in opt) for (const v of await views(page, place)) {
        const list = []; let i = 0, r;
        do { r = await page.run((v, i, n) => fps.without(v, i, 10, n), v, i, FRAMES); list.push(...r.out); i += 10; } while (r.more);
        console.log(`\n${place}, ${v.name}: ${median(list.map(l => l.all)).toFixed(1)} ms with everything`);
        for (const l of list.sort((a, b) => b.ms - a.ms).slice(0, 16)) console.log(`${pad(l.ms.toFixed(2), 7)} ms ${pad(l.triangles, 7)} triangles  ${l.name} (${l.material}) round ${l.at.join(', ')}`);
      } else await table(yard, page, place, await views(page, place));
      const logs = page.logs.filter(l => l.startsWith('error')); if (logs.length) console.log(logs.slice(0, 3).join('\n'));
    } catch (e) { failed = 1; console.log(`${place}: ${e.message.split('\n').slice(0, 3).join(' ')}`); }
    if (page) await close(page);
  }
} finally { await chrome.close(); await site.close(); }
process.exit(failed);

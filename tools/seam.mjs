/* Does one see where one region ends and the next begins? He walks over a passage and back, looking ahead and looking back, and every frame is held against the one before.
     tools/turn.sh node tools/seam.mjs <folder>                      k25/coast → k25/plain, the bridge: 30 m before the line to 30 m behind it, both ways, both looks
     … node tools/seam.mjs <folder> --runs=there-ahead,back-behind   only these of there-ahead, there-behind, back-ahead, back-behind
   Options  --root=<folder>  another copy of the game, to compare    --metres=30  --step=.5    --lines=sharp | normal | low    --reach=1…2.5  as tools/fps.mjs    --weak  one core and no graphics card, as tools/fps.mjs
            --from=k25/coast --to=k25/plain    --mem='{…}'  what the first place has to remember so that the way is open (for the coast it is known here)

   What it writes into the folder, for each run
     <run>.txt        a line for each half metre: where he is (metres before the line, minus: behind it), in which place, and how much the picture changed against the half metre before
                      («changed»: the mean difference of a dot, 0 to 255, and the part of all dots that changed by more than 24). Then the same for every single frame round the line
     <run>-NN.png     the pictures of those half metres, twenty to a sheet, from the first to the last. The frame of the line has a white bar under it
     <run>-line-….png the three frames round the line as they are: the last one of the old place, the first of the new one, and the one after
     times.json       what every frame cost, in ms, until it was really painted: for the frame in which the next place first comes into the picture, and for the one of the line
   and it says at the end, for each run, how the frame of the line stands among the frames round it. Only the 3D picture is looked at: what lies over it (the goal, the name of the region) is HTML.
   Then he stands on the line and looks north, east, south and west, and the two places change over under him while no time passes: both pictures should be one.
     still-<look>-0.png, -1.png   with the first place as his own, and with the second            still-<look>-differs.png   white where a dot is another one
   --still: only that. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, launch, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [, k, v] = a.match(/^--([^=]+)=?([^]*)$/); return [k, v]; }));
const [folder] = args.filter(a => !a.startsWith('--'));
if (!folder) { console.log('node tools/seam.mjs <folder> [--root=…] [--runs=there-ahead,…] [--metres=30] [--step=.5] [--lines=sharp] [--weak]'); process.exit(1); }
const root = resolve(opt.root ?? ROOT), FROM = opt.from ?? 'k25/coast', TO = opt.to ?? 'k25/plain', METRES = +(opt.metres ?? 30), STEP = +(opt.step ?? .5), weak = 'weak' in opt;
const RUNS = (opt.runs ?? 'there-ahead,back-ahead,there-behind,back-behind').split(',');
/* The story of the coast where the bridge is down and she comes along. */
const MEM = { 'k25/plain': { met: true }, 'k25/coast': { met: true, pier: true, letters: true, walked: 6, hands: 4, lamp: true, called: true, wish: true, told: true, bridge: true, sheet: true, rails: { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 } } };
const { serve } = await import(pathToFileURL(join(root, 'tools/browser.mjs')));
await mkdir(folder, { recursive: true });

/* ---------- In the page ---------- */
const PAGE = () => {
  const s = window.seam = {
    grab() { const gl = game.view.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return { w, h, b }; },
    /** How much two pictures differ: the mean of a dot, and the part of the dots that changed by more than 24. */
    differ(p, q) { if (!p || !q || p.b.length !== q.b.length) return [0, 0]; const a = p.b, b = q.b; let sum = 0, many = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); sum += d; if (d > 72) many++; } return [sum / (a.length / 4) / 3, many / (a.length / 4)]; },
    canvas(p, w = p.w, h = p.h) { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const g = c.getContext('2d'), d = g.createImageData(p.w, p.h), row = p.w * 4; for (let y = 0; y < p.h; y++) d.data.set(p.b.subarray((p.h - 1 - y) * row, (p.h - y) * row), y * row); g.putImageData(d, 0, 0); if (w === p.w) return c; const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').drawImage(c, 0, 0, w, h); return t; },
    at() { const o = game.place.scene.userData.offset ?? { x: 0, y: 0, z: 0 }, h = game.hero; return { x: h.x + o.x, z: h.z + o.z }; },
    /** The passage of this place into `to`, and the point of its edge where the way from the other side comes in: in the metres of the country. */
    way(to) {
      const p = (game.place.passages ?? []).find(p => p.to === to), o = game.place.scene.userData.offset ?? { x: 0, y: 0, z: 0 }; if (!p) return null;
      return { x: p.x + o.x, z: p.z + o.z, w: p.w, d: p.d ?? p.w, name: game.name };
    },
    async ready(to, secs = 100) { const from = performance.now(); game.held = false; while (!game.near(to) && performance.now() - from < secs * 1000) { game.prepare(to); await new Promise(r => setTimeout(r, 200)); } await new Promise(r => setTimeout(r, 400)); game.held = true; return game.near(to); },
    /** from, to: points of the country. He stands at `from`, and walks to `to` while the picture looks along `yaw`. Every frame is held against the one before, and every `step` metres a picture is kept. */
    stand({ from, yaw }) {
      const o = game.place.scene.userData.offset ?? { x: 0, y: 0, z: 0 };
      game.held = true; game.stage.cut(); game.input.clear?.(); game.warp(from.x - o.x, from.z - o.z, yaw, .1); game.glide = 1;
      for (let i = 0; i < 60; i++) { game.camera.yaw = yaw; game.camera.idle = 0; game.step(1 / 60); }
      return 1;
    },
    walk({ from, to, yaw, step, tile }) {
      const long = Math.hypot(to.x - from.x, to.z - from.z), frames = [], steps = [], tiles = [], near = [];
      game.camera.yaw = yaw; game.step(1 / 60);   /* what was drawn before this task is no longer there to be read */
      let last = s.grab(), kept = last, next = step, name = game.name, line = -1; tiles.push(s.canvas(last, tile[0], tile[1])); steps.push({ far: 0, name, mean: 0, part: 0 });
      const gl = game.view.renderer.getContext(), one = new Uint8Array(4);
      for (let i = 0; i < 4000; i++) {
        game.camera.yaw = yaw; game.camera.idle = 0;
        const t0 = performance.now(); game.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const ms = performance.now() - t0, k = game.beside?.now?.k ?? 0;   /* until it is really painted */
        const now = s.grab(), p = s.at(), far = Math.hypot(p.x - from.x, p.z - from.z), [mean, part] = s.differ(last, now), swapped = game.name !== name; name = game.name;
        if (swapped) line = frames.length;
        frames.push({ far, name, mean, part, ms, k }); near.push(last); if (near.length > 2) near.shift();
        if (line >= 0 && frames.length - line === 2) s.round = [...near, now].map(q => s.canvas(q).toDataURL('image/png'));   /* the last of the old place, the first of the new one, the one after */
        last = now;
        if (far >= next) { const [m, q] = s.differ(kept, now); steps.push({ far, name, mean: m, part: q, line: line >= 0 && !steps.some(t => t.line) }); tiles.push(s.canvas(now, tile[0], tile[1])); kept = now; next += step; }
        if (far >= long || (frames.length > 120 && frames.at(-1).far - frames.at(-90).far < .05)) break;
      }
      s.tiles = tiles;
      return { frames, steps, line, stuck: frames.at(-1).far < long - 1 };
    },
    /** He stands there and looks that way. The places change over, no time passes: the picture before, after, and where they differ. */
    async still({ at, yaw, to }) {
      const o = game.place.scene.userData.offset ?? { x: 0, y: 0, z: 0 }, turn = () => { game.camera.yaw = yaw; game.camera.pitch = .1; game.camera.idle = 0; };
      game.held = true; game.stage.cut(); game.input.clear?.(); game.warp(at.x - o.x, at.z - o.z, yaw, .1); game.glide = 1;
      for (let i = 0; i < 150; i++) { turn(); game.step(1 / 60); }
      turn(); game.step(0); const a = s.grab(), from = game.name;
      if (!await game.travel(to, { seamless: true }) || game.name !== to) return { failed: `no way from ${from} into ${to}` };
      turn(); game.step(0); const b = s.grab(), [mean, part] = s.differ(a, b);
      const c = document.createElement('canvas'); c.width = a.w; c.height = a.h; const g = c.getContext('2d'), d = g.createImageData(a.w, a.h), row = a.w * 4;
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (a.h - 1 - y) * row + x * 4, v = Math.abs(a.b[i] - b.b[i]) + Math.abs(a.b[i + 1] - b.b[i + 1]) + Math.abs(a.b[i + 2] - b.b[i + 2]), j = y * row + x * 4, w = v > 72 ? 255 : v > 12 ? 120 : a.b[i] >> 3; d.data[j] = d.data[j + 1] = d.data[j + 2] = w; d.data[j + 3] = 255; }
      g.putImageData(d, 0, 0);
      return { mean, part, from, to, pictures: [s.canvas(a).toDataURL('image/png'), s.canvas(b).toDataURL('image/png'), c.toDataURL('image/png')] };
    },
    /** Twenty of the kept pictures as one sheet. */
    sheet(from, cols, rows, marks) {
      const some = s.tiles.slice(from, from + cols * rows); if (!some.length) return null;
      const [w, h] = [some[0].width, some[0].height], c = document.createElement('canvas'); c.width = cols * w; c.height = rows * (h + 14); const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '11px monospace';
      some.forEach((t, i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * (h + 14), m = marks[from + i]; g.drawImage(t, x, y); g.fillStyle = m.line ? '#fff' : '#111'; g.fillRect(x, y + h, w, 14); g.fillStyle = m.line ? '#000' : '#ddd'; g.fillText(m.text, x + 4, y + h + 11); });
      return c.toDataURL('image/png');
    }
  };
};

/* ---------- Out here ---------- */
const site = await serve(), chrome = await launch({ lines: opt.lines ?? 'sharp', reach: +(opt.reach ?? 1), ...(weak ? { gpu: false, cores: '0,1', memory: '3G' } : {}) }), p = await chrome.page(`${site.url}?fast`);
const png = (name, url) => writeFile(join(folder, name), Buffer.from(url.split(',')[1], 'base64'));
const num = (v, n = 6, d = 2) => v.toFixed(d).padStart(n);
let bad = 0;
const times = [];
try {
  await p.until('!!window.game && !!game.place', 60000); await p.run(`(${PAGE})()`);
  await p.run('game.begin(), 1'); await sleep(500);
  await p.run(async (from, mem) => { game.mem.pack = true; await game.travel(from); if (mem) { Object.assign(game.mem, mem); await game.travel(from.split('/')[0]); await game.travel(from); } }, FROM, opt.mem ? JSON.parse(opt.mem) : MEM[FROM] ?? null);
  await sleep(1200);
  if (await p.run('game.name') !== FROM) throw new Error(`nobody arrives in ${FROM}`);
  /* Where the two lines are: the edge of each passage that looks at the other place. */
  const there = await p.run(to => seam.way(to), TO); if (!there) throw new Error(`${FROM} has no passage to ${TO}: is the way open?`);
  if (!await p.run((to, x, z) => { const o = game.place.scene.userData.offset ?? { x: 0, z: 0 }; game.warp(x - o.x, z - o.z + 8, Math.PI, .1); return seam.ready(to); }, TO, there.x, there.z + there.d / 2)) throw new Error(`${TO} did not get ready`);
  await p.run(async (to, mem) => { game.held = false; await game.travel(to, { seamless: true }); Object.assign(game.mem, mem ?? {}); await new Promise(r => setTimeout(r, 300)); game.held = true; }, TO, MEM[TO] ?? null);
  const back = await p.run(to => seam.way(to), FROM); if (!back) throw new Error(`${TO} has no passage back to ${FROM}`);
  await p.run(async to => { game.held = false; await game.travel(to, { seamless: true }); await new Promise(r => setTimeout(r, 300)); game.held = true; }, FROM);
  /* The way goes from the middle of one passage to the middle of the other, and the line of each is where that way enters it. */
  const dx = there.x - back.x, dz = there.z - back.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, edge = q => Math.abs(ux) > Math.abs(uz) ? q.w / 2 : q.d / 2;
  const lineThere = { x: there.x - ux * edge(there), z: there.z - uz * edge(there) }, lineBack = { x: back.x + ux * edge(back), z: back.z + uz * edge(back) }, north = Math.atan2(ux, uz);
  console.log(`${FROM} → ${TO}: the line is at ${lineThere.x.toFixed(1)}, ${lineThere.z.toFixed(1)} of the country, and back at ${lineBack.x.toFixed(1)}, ${lineBack.z.toFixed(1)}. ${root === ROOT ? '' : `The copy in ${root}. `}${weak ? 'One core, no graphics card. ' : ''}Picture ${await p.run('game.view.width + "×" + game.view.height')}, ${await p.run('game.pace.step')}.\n`);
  for (const run of 'still' in opt ? [] : RUNS) {
    const [way, look] = run.split('-'), goes = way === 'there', line = goes ? lineThere : lineBack, s = goes ? 1 : -1, yaw = (goes ? north : north + Math.PI) + (look === 'behind' ? Math.PI : 0), place = goes ? FROM : TO, other = goes ? TO : FROM;
    if (await p.run('game.name') !== place) await p.run(async to => { game.held = false; await game.travel(to, { seamless: true }); await new Promise(r => setTimeout(r, 300)); game.held = true; }, place);
    const from = { x: line.x - s * ux * METRES, z: line.z - s * uz * METRES }, to = { x: line.x + s * ux * METRES, z: line.z + s * uz * METRES };
    await p.run((x, z, o) => { const off = game.place.scene.userData.offset ?? { x: 0, z: 0 }; game.held = false; game.warp(x - off.x, z - off.z, 0, .1); return seam.ready(o); }, line.x - s * ux * 12, line.z - s * uz * 12, other);
    const key = look === 'behind' ? 'KeyS' : 'KeyW';
    await p.run(o => seam.stand(o), { from, yaw });
    await p.down(key);
    const r = await p.run(o => seam.walk(o), { from, to, yaw, step: STEP, tile: [384, 216] });
    await p.up(key);
    const { frames, steps, line: at } = r, marks = steps.map(t => ({ line: !!t.line, text: `${num(METRES - t.far, 6, 1)} m ${t.name.split('/').at(-1)} ${num(t.mean, 5)}` }));
    const text = [`${run}: ${place} → ${other}, the picture looks ${look === 'behind' ? 'back' : 'ahead'}. Every ${STEP} m: metres before the line, place, mean change of a dot (0 to 255), part of the dots that changed much`,
      ...steps.map(t => `${num(METRES - t.far, 7, 1)}  ${t.name.padEnd(10)} ${num(t.mean)}  ${num(t.part * 100, 5, 1)} %${t.line ? '   ← the line' : ''}`), '',
      'Every frame round the line (a sixtieth of a second each):', ...frames.map((f, i) => ({ f, i })).filter(({ i }) => at >= 0 && Math.abs(i - at) <= 12).map(({ f, i }) => `${num(METRES - f.far, 7, 2)}  ${f.name.padEnd(10)} ${num(f.mean, 7, 3)}  ${num(f.part * 100, 6, 2)} %${i === at ? '   ← the line' : ''}`)].join('\n');
    await writeFile(join(folder, `${run}.txt`), text + '\n');
    for (let i = 0, n = 0; i < steps.length; i += 20, n++) { const url = await p.run((i, marks) => seam.sheet(i, 5, 4, marks), i, marks); if (url) await png(`${run}-${String(n).padStart(2, '0')}.png`, url); }
    if (at >= 0) { const round = await p.run('seam.round'); for (const [i, url] of (round ?? []).entries()) await png(`${run}-line-${['0-before', '1-the-line', '2-after'][i]}.png`, url); }
    /* How the frame of the line stands among its neighbours, and the half metre of the line among the half metres. */
    const around = frames.filter((_, i) => at >= 0 && i !== at && Math.abs(i - at) <= 30).map(f => f.mean).sort((a, b) => a - b), most = around.at(-1) ?? 0, usual = around[around.length >> 1] ?? 0, cut = frames[at]?.mean ?? 0;
    const halves = steps.slice(1).map(t => t.mean), lineStep = steps.find(t => t.line), others = steps.slice(1).filter(t => !t.line).map(t => t.mean).sort((a, b) => a - b), worst = steps.slice(1).reduce((a, t) => t.mean > a.mean ? t : a, steps[1]);
    const seen = at < 0 ? 'NO LINE WAS CROSSED' : cut > most * 1.15 ? `the frame of the line changes ${cut.toFixed(2)}: ${(cut / (usual || 1)).toFixed(1)} × the usual frame round it (${usual.toFixed(2)}), ${(cut / (most || 1)).toFixed(1)} × the largest (${most.toFixed(2)})   ← IT IS SEEN` : `the frame of the line changes ${cut.toFixed(2)}, the usual frame round it ${usual.toFixed(2)}, the largest ${most.toFixed(2)}`;
    if (at < 0 || cut > most * 1.15 || r.stuck) bad++;
    /* What a frame costs: the usual one, the one in which the next place first comes into the picture, the one of the line, and the dearest */
    const cost = frames.map(f => f.ms).sort((a, b) => a - b), mid = cost[cost.length >> 1], first = frames.findIndex(f => f.k > 0 && f.name === place), dear = frames.map((f, i) => ({ ...f, i })).sort((a, b) => b.ms - a.ms).slice(0, 4);
    times.push({ run, ms: frames.map(f => f.ms), first, at });
    console.log(`${run.padEnd(13)} ${seen}${r.stuck ? '   HE GOT STUCK' : ''}\n${' '.repeat(14)}a frame costs ${mid.toFixed(1)} ms${first >= 0 ? `, the one in which ${other} first comes into the picture ${frames[first].ms.toFixed(1)}` : ''}${at >= 0 ? `, the one of the line ${frames[at].ms.toFixed(1)}` : ''}; the dearest: ${dear.map(f => `${f.ms.toFixed(0)} at ${(METRES - f.far).toFixed(1)} m`).join(', ')}\n${' '.repeat(14)}half metres: the one of the line ${lineStep ? lineStep.mean.toFixed(2) : '?'}, the usual one ${(others[others.length >> 1] ?? 0).toFixed(2)}, the largest ${worst.mean.toFixed(2)} at ${(METRES - worst.far).toFixed(1)} m before the line (${halves.length} of them)`);
  }
  if (times.length) await writeFile(join(folder, 'times.json'), JSON.stringify(times));   /* ms of every frame, for whoever wants to hold several runs against each other */
  /* On the line itself, without a step and without time: the two places change over. */
  console.log('\nStanding on the line while the places change over, no time between the two pictures. Mean change of a dot, and the part of the dots that changed much:');
  const mid = { x: (lineThere.x + lineBack.x) / 2, z: (lineThere.z + lineBack.z) / 2 };
  for (const [name, turn] of [['ahead', 0], ['right', -Math.PI / 2], ['behind', Math.PI], ['left', Math.PI / 2]]) for (const [a, b] of [[FROM, TO], [TO, FROM]]) {
    if (await p.run('game.name') !== a) await p.run(async to => { game.held = false; await game.travel(to, { seamless: true }); await new Promise(r => setTimeout(r, 300)); game.held = true; }, a);
    await p.run((x, z, o) => { const off = game.place.scene.userData.offset ?? { x: 0, z: 0 }; game.held = false; game.warp(x - off.x, z - off.z, 0, .1); return seam.ready(o); }, mid.x, mid.z, b);
    const r = await p.run(o => seam.still(o), { at: mid, yaw: north + turn, to: b });
    if (r.failed) { console.log(`${name.padEnd(8)} ${r.failed}`); bad++; continue; }
    const id = `still-${name}-${a.split('/').at(-1)}-${b.split('/').at(-1)}`; for (const [i, url] of r.pictures.entries()) await png(`${id}-${['0', '1', 'differs'][i]}.png`, url);
    /* Whoever comes along (Γιαγιά) is another actor over there, and never stands to the dot as the first did: she is one or two dots in a hundred. More than that is a thing that changes */
    console.log(`${name.padEnd(8)} ${a} → ${b}   ${num(r.mean, 6, 3)}  ${num(r.part * 100, 6, 2)} %${r.part > .02 ? '   ← IT IS SEEN' : ''}`); if (r.part > .02) bad++;
  }
  if (p.logs.some(l => l.startsWith('error'))) console.log(p.logs.filter(l => l.startsWith('error')).slice(0, 4).join('\n'));
} catch (e) { console.log(String(e.stack ?? e).slice(0, 1500)); bad++; }
await chrome.close(); await site.close();
process.exit(bad ? 1 : 0);

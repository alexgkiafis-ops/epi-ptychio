/* Is there a way out of the world? Tries what a stubborn player does: from every point he can reach he runs and jumps in eight directions, with the real
   legs (player/motor.js) against the real walls, until nothing new is found. Whoever ends outside `IN`, or in the water, has left the place: the tool says from
   where he jumped, every step back to the start.
     tools/turn.sh node tools/play.mjs tools/play/escape.mjs <folder> [--place=k25/coast] [--from=x,z;x,z] [--all]     --all: the whole map in reach.json */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
/* where one may be, [x0, x1, z0, z1]. dry: whoever is lower than this is in the water, but on the ground `wade` */
export const IN = { 'k25/coast': { from: [[80.8, -1.2], [20, 0], [-30, 0]], rooms: [[68, 95.7, -11.1, 11.1], [-13, 68.5, -46.4, 46], [2.8, 9.2, -57, -45], [-30, 40, -130, -53.9], [-84, -12, -14, 14]], dry: .55, wade: [-14.6, 30.2, 29.4, 47] },
  /* The two metres of shallows stop at the sea wall. Only the two decks go on (STRAND in land/far/strand.js). */
  'k25/plain': { from: [[40, 62.6], [0, 10]], rooms: [[-99.2, 68.2, -59.8, 60], [37.6, 42.4, 58, 70.4],
    [-99.2, 3, 60, 62], [-19.28, -16.72, 62, 73], [-63.28, -60.72, 62, 74], [68.2, 72.4, 34.45, 37.55], [48.5, 51.5, -64, -59.8]], dry: .6, wade: [-99.2, 3, 60, 62] } };
export default async p => {
  const place = p.options.place ?? 'k25/coast', { from, rooms, dry = -Infinity, wade = [0, 0, 0, 0] } = IN[place], start = typeof p.options.from === 'string' ? p.options.from.split(';').map(q => q.split(',').map(Number)) : from, folder = process.argv.slice(2).filter(a => !a.startsWith('--'))[1] ?? '.';
  await mkdir(folder, { recursive: true });
  await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const c = save.course('k25').places; Object.assign(c['k25/coast'] ??= {}, { seen: true, hill: 'told', met: true, pier: true, hands: 4, walked: 6, next: true, called: true, lamp: true, wish: true, told: true, bridge: true, sheet: true }); save.keep(); })()`);
  await p.begin(); await p.travel(place); await p.wait(1);
  await p.run(`(async () => { const { motor, drive } = await import('/src/player/motor.js'), { floorAt } = await import('/src/engine/physics.js'); const w = game.place.world, seen = new Map(), queue = [], key = (x, y, z) => [x, y, z].map(v => Math.round(v / 1.1)).join();
    const meet = (b, by, how) => { const k = key(b.x, b.y, b.z); if (seen.has(k)) return; const e = { k, x: b.x, y: b.y, z: b.z, by, how, out: !${JSON.stringify(rooms)}.some(([a, c, d, e]) => b.x >= a && b.x <= c && b.z >= d && b.z <= e) || b.y < ${dry === -Infinity ? -1e9 : dry} && !(([a, c, d, e]) => b.x >= a && b.x <= c && b.z >= d && b.z <= e)(${JSON.stringify(wade)}) }; seen.set(k, e); if (!e.out) queue.push(e); };
    for (const [x, z] of ${JSON.stringify(start)}) { const y = floorAt(w, x, z, .27, 40); meet({ x, y, z }, null, 'start'); }
    window.escape = { seen, queue, go(ms) { const t = performance.now(); while (queue.length && performance.now() - t < ms) { const e = queue.shift(); for (let d = 0; d < 8; d++) for (const jump of [false, true]) { const m = motor(e.x, e.z, 0, e.y), want = { x: Math.sin(d * Math.PI / 4), z: Math.cos(d * Math.PI / 4), dash: true, jump: false }; m.hurry = 1; m.body.vx = want.x * 9; m.body.vz = want.z * 9; m.sinceGround = 0;
      for (let i = 0; i < 90; i++) { want.jump = jump && i === 1; drive(m, w, want, 1 / 45); m.events.length = 0; if (i > (jump ? 6 : 9) && m.body.grounded) break; } if (m.body.y > -30) meet(m.body, e.k, d * 45 + (jump ? ' jump' : '')); } } return queue.length; } }; })()`);
  let left = 1, turns = 0; while (left && turns++ < 900) left = await p.run(`escape.go(1500)`);
  const all = JSON.parse(await p.run(`JSON.stringify([...escape.seen.values()].map(e => ({ ...e, x: +e.x.toFixed(2), y: +e.y.toFixed(2), z: +e.z.toFixed(2) })))`)), by = new Map(all.map(e => [e.k, e])), out = all.filter(e => e.out);
  console.log(`REACH ${all.length} points, ${out.length} outside, ${left} not tried`);
  if ('all' in p.options) await writeFile(join(folder, 'reach.json'), JSON.stringify(all));
  const shown = []; for (const e of out) { if (shown.some(q => Math.hypot(q.x - e.x, q.z - e.z) < 6)) continue; shown.push(e); const way = []; for (let q = e; q && way.length < 7; q = by.get(q.by)) way.push(`${q.x},${q.y},${q.z} (${q.how})`); console.log('OUT', way.join(' <- ')); if (shown.length > 25) break; }
  p.ok('nobody gets out of the place', !out.length, out.length);
};

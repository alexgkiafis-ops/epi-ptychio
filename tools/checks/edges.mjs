/* «Από κανένα σημείο και καμία γωνία της κάμερας δεν φαίνεται άκρη του κόσμου.»
   Stands on places all over the yard, looks everywhere, and searches the picture for three things:
   sky where there should be ground, walls seen from behind, and gaps in the sky itself. */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inspect } from '../report.mjs';
import { STEPS, outside, worldAt } from '../../src/world/layout.js';
import { explore, spread } from '../reach.mjs';

/* Starting from the outermost places, where the edges are closest. */
const spots = spread(explore().places.sort((a, b) => Math.max(Math.abs(b.x), Math.abs(b.z) * 1.2) - Math.max(Math.abs(a.x), Math.abs(a.z) * 1.2)));

await inspect(async (page, ok) => {
  const info = await page.run(async () => { window.edge = (await import('/tools/look.js')).prepare(game); return { skies: edge.skies }; });
  const turn = n => Array.from({ length: n }, (_, i) => i / n * 2 * Math.PI);
  const deg = a => Math.round(a * 180 / Math.PI), place = w => [w.x.toFixed(3), w.z.toFixed(3), deg(w.yaw), deg(w.pitch)].join();
  const show = list => { const worst = list.sort((a, b) => b.n - a.n).slice(0, 5); return list.length ? `${list.length} views. Worst (x,z,yaw,pitch): ` + worst.map(w => `${place(w)} (${w.n} pixels, first at ${w.at}% of the picture, camera ${w.cam})`).join('; ') : ''; };
  /* When something is wrong, leave behind the pictures it was judged by. */
  const save = async (name, list, withSky = false) => {
    if (!list.length) return;
    const dir = mkdtempSync(join(tmpdir(), 'edges-'));
    for (const w of list.slice(0, 4)) {
      const url = await page.run((x, z, a, b, s) => edge.picture(x, z, a, b, s), w.x, w.z, w.yaw, w.pitch, withSky);
      writeFileSync(join(dir, `${name} ${place(w).replaceAll(',', ' ')}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(`  pictures: ${dir} (magenta: sky, red: the back of a wall)`);
  };
  let views = 0; const hole = [], behind = [];
  const see = async spots => { for (let i = 0; i < spots.length; i += 12) { const r = await page.run((l, y, p) => edge.look(l, y, p, false), spots.slice(i, i + 12), turn(12), [-.42, .1, .6]); views += r.views; hole.push(...r.hole); behind.push(...r.behind); } };
  await see(spots);
  /* When the last desk has gone the way is open as far as the gate, and there is more to see. */
  const far = spread(explore({ world: worldAt(STEPS), spawn: { x: 14, z: 10 }, outside: p => p.x < 13 || outside(p, STEPS) }).places.filter(p => p.x >= 13.5).sort((a, b) => b.x - a.x), 1.2);
  await page.run(() => game.place.setDesks(1));
  await see(far);
  await page.run(() => game.place.setDesks(0));
  console.log(`  ${spots.length + far.length} places, ${views} views, sky: ${info.skies.join(', ') || 'background only'}`);
  ok('the ground never ends', !hole.length, show(hole));
  ok('no wall is seen from behind', !behind.length, show(behind));
  await save('hole', hole); await save('behind', behind);
  if (info.skies.length) { const r = await page.run((l, y, p) => edge.look(l, y, p, true), spots.filter((_, i) => i % 24 === 0), turn(10), [-.42, .1]); ok('the sky has no gaps', !r.hole.length, show(r.hole)); await save('sky', r.hole, true); }

  /* The classroom: a closed box, so any background at all is a hole. */
  const room = await page.run(async () => {
    game.held = false; game.begin();
    await game.travel('k25');
    const { explore, spread } = await import('/tools/reach.mjs'), { world, spawn } = game.place;
    const r = explore({ world, spawn, outside: p => Math.abs(p.x) > 5.5 || Math.abs(p.z) > 5.5 || p.y < -.01 || p.y > 2 });
    window.edge = (await import('/tools/look.js')).prepare(game);
    return { name: game.name, leaks: r.leaks, places: r.places.length, spots: spread(r.places, .9) };
  });
  const seen = { views: 0, hole: [], behind: [] };
  for (let i = 0; i < room.spots.length; i += 12) { const r = await page.run((l, y, p) => edge.look(l, y, p, false, true), room.spots.slice(i, i + 12), turn(12), [-.42, .1, .6]); seen.views += r.views; seen.hole.push(...r.hole); seen.behind.push(...r.behind); }
  console.log(`  classroom: ${room.places} places reached, ${seen.views} views`);
  ok('nobody leaves the classroom except by the door', room.name === 'k25' && !room.leaks.length, room.leaks.slice(0, 5).join('; '));
  ok('the classroom has no holes', !seen.hole.length, show(seen.hole));
  ok('no wall of the classroom is seen from behind', !seen.behind.length, show(seen.behind));
  await save('hole', seen.hole); await save('behind', seen.behind);
}, { width: 640, height: 360 });

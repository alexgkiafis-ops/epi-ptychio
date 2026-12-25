/* The game as players will get it: built, served as plain files, and small. Does every place that is open arrive there, and is nothing in it that is only for us?
   What a view costs in each of them is in edges.mjs and land.mjs. The book has had a page of its own on the site since 25/12/2026, so its files no longer count as the game's. */
import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { OPEN } from '../../src/game/places.js';
import { COMING, inspect } from '../report.mjs';

await inspect(async (page, ok, server) => {
  const files = (await readdir(server.outDir, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)), size = new Map(), text = new Map();
  for (const f of files) { const all = await readFile(f), words = /\.(js|css|html|svg)$/.test(f); size.set(f, words ? gzipSync(all).length : all.length); text.set(f, words ? all.toString() : ''); }
  /* All that one page can ever ask for: whatever it names, and whatever that names. The site has two pages, the game and the book of the course (vite.config.js), and nobody is sent both at once. */
  const asks = page => { const seen = new Set([join(server.outDir, page)]); for (const f of seen) for (const g of files) if (!seen.has(g) && !g.endsWith('.html') && text.get(f).includes(basename(g))) seen.add(g); return [...seen]; }, kB = list => (list.reduce((s, f) => s + size.get(f), 0) / 1000).toFixed(0);
  const whole = asks('index.html'), pages = files.filter(f => !whole.includes(f));
  ok('the game is small', kB(whole) < 1500, `${whole.length} files, ${kB(whole)} of 1500 kB to download, if one goes everywhere`);
  ok.note(`beside it, on a page of its own, the book: ${pages.length} files, ${kB(pages)} kB`);
  const code = [...text.values()].join('\n');
  ok('nor any of our test places', !/Δοκιμαστήριο|Φωτογραφία τμήματος|Εδώ δοκιμάζονται όλα/.test(code));
  ok('no sound files inside', !files.some(f => /\.(wav|mp3|ogg|m4a|webm)$/.test(f)));

  await page.until('Object.values(game.audio.parts.shelves.voices).length === 5', 60000);
  ok('the sounds are made in the background', await page.run('Object.values(game.audio.parts.shelves.band).every(l => l.full)'));

  await page.run(() => { game.begin(); game.glide = 1; });
  /** Something is drawn there, and he can go on playing. */
  const there = name => page.run(async name => {
    const came = game.name === name || await game.travel(name);
    await new Promise(r => setTimeout(r, 400));
    return { came, name: game.name, playing: ['play', 'scene'].includes(game.mode), triangles: game.view.renderer.info.render.triangles };
  }, name);
  for (const name of OPEN) { const r = await there(name); ok(`${name} arrives`, r.came && r.name === name && r.playing && r.triangles > 1000, `${r.triangles} triangles`); }
  /* The players do not have what is not on the list, and asking for it does no harm. */
  const [closed] = COMING;
  if (closed) { const was = page.logs.length, r = await there(closed); page.logs.splice(was); ok('and nobody gets into one that is not open', !r.came && r.name !== closed && r.playing, closed); }
}, { built: true, begin: false, width: 640, height: 360 });

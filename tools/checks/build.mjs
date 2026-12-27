/* The game as players will get it: built, served as plain files, and small. Does every place that is open arrive there, and is nothing in it that is only for us?
   What a view costs in each of them is in edges.mjs and land.mjs. The book lies in the bag, and nothing of it is sent before he opens it (src/book/ingame.js), so its files are counted apart.
   So are the tests on the test floor (src/trials): they come and go, and only whoever walks there asks for them.
   On the site it has no page of its own (vite.config.js). */
import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { OPEN } from '../../src/game/places.js';
import { COMING, inspect } from '../report.mjs';

await inspect(async (page, ok, server) => {
  const files = (await readdir(server.outDir, { recursive: true, withFileTypes: true })).filter(f => f.isFile() && !f.parentPath.endsWith('.vite')).map(f => join(f.parentPath, f.name)), size = new Map(), text = new Map();
  for (const f of files) { const all = await readFile(f), words = /\.(js|css|html|svg)$/.test(f); size.set(f, words ? gzipSync(all).length : all.length); text.set(f, words ? all.toString() : ''); }
  /* All that one page can ever ask for: whatever it names, and whatever that names. */
  const asks = page => { const seen = new Set([join(server.outDir, page)]); for (const f of seen) for (const g of files) if (!seen.has(g) && !g.endsWith('.html') && text.get(f).includes(basename(g))) seen.add(g); return [...seen]; }, kB = list => (list.reduce((s, f) => s + size.get(f), 0) / 1000).toFixed(0);
  /* And of that, what only the open book asks for. The build says itself who asks for whom, at once (imports) or later (dynamicImports). Doors: what the game fetches of the book, later. */
  const parts = JSON.parse(await readFile(join(server.outDir, '.vite/manifest.json'), 'utf8')), theirs = keys => [...keys].flatMap(k => [parts[k].file, ...parts[k].css ?? [], ...parts[k].assets ?? []]).map(f => join(server.outDir, f));
  const reach = (from, shut = () => false) => { const seen = new Set(from); for (const k of seen) for (const n of [...parts[k].imports ?? [], ...(parts[k].dynamicImports ?? []).filter(n => !shut(n))]) seen.add(n); return seen; };
  const doors = new Set(), floor = new Set(), played = theirs(reach(['index.html'], n => n.startsWith('src/book/') ? doors.add(n) : n.startsWith('src/trials/') && floor.add(n)));
  const only = (from, shut) => theirs(reach(from, shut)).filter((f, i, all) => !played.includes(f) && all.indexOf(f) === i), read = only(doors), tried = only(floor, n => n.startsWith('src/book/')), whole = asks('index.html').filter(f => !read.includes(f) && !tried.includes(f)), pages = files.filter(f => !whole.includes(f) && !read.includes(f) && !tried.includes(f));
  /* 1600 since 27/12/2026: the plain, the town, the wheel and the others who play are in it now. Nobody waits for all of it: each place comes when its door does. */
  ok('the game is small', kB(whole) < 1600, `${whole.length} files, ${kB(whole)} of 1600 kB to download, if one goes everywhere`);
  ok('the book comes when he opens it, and not before', read.length > 40, `${read.length} files, ${kB(read)} kB, if one reads it all, behind ${[...doors].map(n => basename(n).replace(/^_|-[^-]*\.js$|\.js$/g, '')).join(', ')}`);
  /* 110 since 27/12/2026 (80 before): three whole games stand there now. It comes with the maker's word, once, and nobody else asks for it. */
  ok('the test floor is small, and nobody pays for it who does not go there', tried.length > 1 && kB(tried) < 110, `${tried.length} files, ${kB(tried)} of 110 kB`);
  ok.note(`and beside them, which no page names by itself: ${pages.length} files, ${kB(pages)} kB`);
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

/* The game as players will get it: built, served as plain files, within the limits of docs/tech.md. */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { inspect } from '../report.mjs';

/* Pictures are at most 128 × 128 (atlas() in paint.js complains otherwise). Packed sheets, the sky, the map of light and
   what is written on things (src/engine/writing.js) may be larger. */
const LIMIT = { calls: 300, triangles: 30000, memory: 8, sizes: { sheet: [256, 1024], sky: [1536, 192], light: [320, 160], writing: [1024, 1024], other: [128, 128] } };
const judge = list => {
  const big = list.filter(t => { const [w, h] = LIMIT.sizes[t.name] ?? LIMIT.sizes.other; return t.w > w || t.h > h; }), memory = list.reduce((a, t) => a + t.w * t.h * 4 * (t.mips ? 4 / 3 : 1), 0) / 1e6;
  return [!big.length && memory <= LIMIT.memory, `${list.length} textures, ${memory.toFixed(1)} of ${LIMIT.memory} MB` + (big.length ? '. Too big: ' + big.map(t => `${t.name || 'no name'} ${t.w}×${t.h}`).join(', ') : '')];
};

await inspect(async (page, ok, server) => {
  const files = (await readdir(server.outDir, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => join(f.parentPath, f.name));
  let raw = 0, packed = 0;
  for (const f of files) { raw += (await stat(f)).size; packed += /\.(js|css|html|svg)$/.test(f) ? gzipSync(await readFile(f)).length : (await stat(f)).size; }
  ok('the build is small', packed < 1.5e6, `${files.length} files, ${(packed / 1000).toFixed(0)} kB to download (${(raw / 1000).toFixed(0)} kB unpacked)`);
  const code = (await Promise.all(files.filter(f => /\.(js|html)$/.test(f)).map(f => readFile(f, 'utf8')))).join('\n');
  ok('nor any of our test places', !/Δοκιμαστήριο|Φωτογραφία τμήματος|Εδώ δοκιμάζονται όλα/.test(code));
  ok('no sound files inside', !files.some(f => /\.(wav|mp3|ogg|m4a|webm)$/.test(f)));

  await page.until('Object.values(game.audio.parts.shelves.voices).length === 5', 30000);
  ok('the sounds are made in the background', await page.run('Object.values(game.audio.parts.shelves.band).every(l => l.full)'));

  /* The heaviest view in the yard, among many */
  const worst = await page.run(async () => {
    game.held = true; game.begin(); game.glide = 1;
    const best = { calls: 0, triangles: 0 }, info = game.view.renderer.info.render;
    for (let x = -14; x <= 17; x += 3) for (let z = -11.5; z <= 11.5; z += 3.2) for (let a = 0; a < 8; a++) { game.warp(x, z, a * Math.PI / 4, .1); game.step(1 / 60); best.calls = Math.max(best.calls, info.calls); best.triangles = Math.max(best.triangles, info.triangles); }
    return best;
  });
  const textures = () => page.run(() => {
    const list = new Set(); game.place.scene.traverse(o => { for (const m of [o.material ?? []].flat()) for (const v of Object.values(m)) if (v?.isTexture) list.add(v); });
    return [...list].map(t => ({ name: t.name, w: t.image?.width ?? 0, h: t.image?.height ?? 0, mips: t.generateMipmaps || t.mipmaps.length > 1 }));
  });
  ok('objects in the heaviest view', worst.calls <= LIMIT.calls, `${worst.calls} of ${LIMIT.calls}`);
  ok('triangles in the heaviest view', worst.triangles <= LIMIT.triangles, `${worst.triangles} of ${LIMIT.triangles}`);
  ok('textures of the yard', ...judge(await textures()));

  await page.run(() => { game.held = false; game.travel('k25'); });
  await page.until('game.name === "k25" && game.mode === "play"', 15000);
  const room = await page.run(() => {
    game.held = true;
    const best = { calls: 0, triangles: 0 }, info = game.view.renderer.info.render;
    for (let a = 0; a < 8; a++) { game.warp(0, 0, a * Math.PI / 4, .1); game.step(1 / 60); best.calls = Math.max(best.calls, info.calls); best.triangles = Math.max(best.triangles, info.triangles); }
    return best;
  });
  ok('the classroom arrives when you walk in', room.triangles > 0 && room.triangles <= LIMIT.triangles, `${room.calls} objects, ${room.triangles} triangles`);
  ok('textures of the classroom', ...judge(await textures()));
}, { built: true, begin: false, width: 640, height: 360 });

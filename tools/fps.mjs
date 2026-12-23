/* npm run fps: how fast the game runs, next to the first demo, measured the same way and at the same time.
   Weak computer: one processor core (two threads) and no graphics card. Run it when nothing else is running.
   fps: at the browser's normal pace, so at most 60. ms: what one frame costs, until it is really painted.
   node tools/fps.mjs gpu   with this computer's own graphics card */
import { readFile } from 'node:fs/promises';
import { availableParallelism, cpus } from 'node:os';
import { launch, serve, sleep } from './browser.mjs';

const gpu = process.argv.includes('gpu'), SECONDS = 4;
const read = f => readFile(f, 'utf8').then(s => s.trim()).catch(() => '');
const power = { Discharging: 'on battery', Charging: 'plugged in', Full: 'plugged in', 'Not charging': 'plugged in' }[await read('/sys/class/power_supply/BAT0/status')] ?? 'power unknown';
console.log(`${cpus()[0].model}, ${availableParallelism()} threads, ${power}. ${gpu ? 'Graphics card' : 'One core, no graphics card'}, window 1280×720.\n`);

const site = await serve({ built: true }), demo = await serve();
const chrome = await launch({ gpu, cores: gpu ? null : '0,1' });
const row = (name, r) => console.log(`${r.fps.toFixed(1).padStart(7)} fps ${r.ms.toFixed(1).padStart(6)} ms   slow frames ${r.slow.toFixed(0).padStart(3)} ms   ${r.calls ? `${String(r.calls).padStart(3)} objects ${String(r.triangles).padStart(6)} triangles ${r.size}` : ''.padEnd(38)}  ${name}`);

/* The demo has no measuring of its own, so time its frames from outside: its code, and then waiting for the picture. */
const PROBE = `(() => {
  const contexts = new Set(), get = HTMLCanvasElement.prototype.getContext, ask = window.requestAnimationFrame, one = new Uint8Array(4);
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { const c = get.call(this, kind, ...rest); if (/webgl/.test(kind) && c) contexts.add(c); return c; };
  window.probe = { on: false, list: [] };
  window.requestAnimationFrame = f => ask.call(window, now => {
    if (!probe.on) return f(now);
    const from = performance.now();
    f(now);
    for (const c of contexts) c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, one);
    probe.list.push(performance.now() - from);
  });
})()`;
try {
  /* The demo first and last, so that a computer that slows down with heat favours neither. */
  const reference = async () => {
    const p = await chrome.page('about:blank');
    await p.send('Page.enable'); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
    await p.send('Page.navigate', { url: demo.url + 'demos/stop-motion.html' });
    await p.until('window.probe && document.readyState === "complete"'); await sleep(2000);
    const r = await p.run(async (url, s) => {
      const r = await (await import(url)).count(s);
      probe.on = true; await new Promise(r => setTimeout(r, 1500)); probe.on = false;
      const list = probe.list.slice(3).sort((a, b) => a - b);
      return { ...r, ms: list[list.length >> 1] };
    }, '/src/bench.js', SECONDS);
    await p.send('Page.close').catch(() => {});
    return r;
  };
  row('demo (reference), before', await reference());
  const page = await chrome.page(site.url);
  await page.until('!!window.game && Object.values(game.audio.parts.shelves.voices).length === 5', 90000);
  for (const r of await page.run(s => game.bench(s), SECONDS)) row(r.name, r);
  if (page.logs.length) console.log(page.logs.join('\n'));
  await page.send('Page.close').catch(() => {});

  /* As a player gets it: resolution on «auto», left to decide for itself in the heaviest view. */
  const fresh = await chrome.page(site.url);
  await fresh.until('!!window.game && Object.values(game.audio.parts.shelves.voices).length === 5', 90000);
  const auto = await fresh.run(async s => {
    game.begin(); game.glide = 1; game.choose('lines', 'auto'); game.warp(9, 2, Math.PI / 2, .1);
    for (const end = performance.now() + 14000; performance.now() < end && game.pace.tried >= 0;) await new Promise(r => setTimeout(r, 200));
    const { cost, count } = await game.bench.tools(), r = await count(s), info = game.view.renderer.info.render;
    return { ...r, ms: cost(game), calls: info.calls, triangles: info.triangles, size: `${game.view.width}×${game.view.height}` };
  }, SECONDS);
  row('θρανία και στοά, αυτόματη ανάλυση', auto);
  await fresh.send('Page.close').catch(() => {});
  row('demo (reference), after', await reference());
} finally { await chrome.close(); await site.close(); await demo.close(); }
process.exit(0);

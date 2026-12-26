/* Does the game stand still for a moment after he has come in, because we build or paint something for later? (The user, 26/12/2026: «when you load into the adventure world first time … drops the fps to around 20 for few seconds
   … had also noticed it happening once when crossing the bridge».) With this computer's own graphics card, as he plays: the page is loaded, he presses «Συνέχισε», and every frame is written down.
     tools/turn.sh --alone node tools/lag.mjs [k25/coast k25/plain k25/town k25/wheel]     where he goes on: all four if none is named
     … --bridge      he comes over the bridge from the village, just after the page has been loaded        --secs=12     --no-gpu --cores=1  a weak computer
     … --sleep       from the class, the same trip as when his eyes close, without waiting for the lecture
   It prints the frames of every second and the longest one, and then every stretch of our own code that held a frame for more than --most=12 ms, with what was at work in it. It ends with 1 if one second after the
   curtain is open there is one over twice that, or a second with less than 50 frames. */
import { launch, serve, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [, k, v] = a.match(/^--([^=]+)=?([^]*)$/); return [k, v]; })), names = args.filter(a => !a.startsWith('--')), MOST = +(opt.most ?? 12), SECS = +(opt.secs ?? 12);
const places = 'bridge' in opt || 'sleep' in opt ? ['k25/coast'] : names.length ? names : ['k25/coast', 'k25/plain', 'k25/town', 'k25/wheel'], AT = { 'k25/coast': 'bridge' in opt ? [6, -44] : [20, -20], 'k25/plain': [40, 40], 'k25/town': [48, 86], 'k25/wheel': [-60, 30] };
const site = await serve(); let bad = 0;
for (const place of places) {
  const chrome = await launch({ lines: null, gpu: !('no-gpu' in opt), ...(opt.cores && { cores: opt.cores }), width: 1860, height: 928, memory: '3G' }), p = await chrome.page(site.url + '?fast');
  try {
    await p.until('!!window.game && !!game.place', 60000); await p.run('game.begin(), 1'); await sleep(300);
    if ('sleep' in opt) {
      await p.run(() => { game.mem.pack = true; return game.travel('k25'); }); await sleep(2500);
    } else {
      await p.run(() => { game.mem.pack = true; return game.travel('k25/coast'); });
      await p.run(() => { Object.assign(game.mem, { seen: true, hill: 'told', heard: true, met: true, pier: true, letters: true, walked: 6, hands: 4, lamp: true, called: true, wish: true, told: true, bridge: true, sheet: true }); game.keep(); return 1; });
      if (place !== 'k25/coast') await p.run(name => game.travel(name), place);
      await p.run((x, z) => { game.stage.cut(); game.frame(null); game.warp(x, z, Math.PI, .1); game.keep(); return 1; }, ...AT[place]); await sleep(2500);
      await p.run(() => { location.reload(); return 1; }).catch(() => 0); await sleep(1500); await p.until('!!window.game && !!game.place', 60000); await sleep(1500);
    }
    const card = await p.run(() => { const gl = game.view.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER); });
    await p.send('Profiler.enable'); await p.send('Profiler.setSamplingInterval', { interval: 500 }); await p.send('Profiler.start');
    await p.run(asleep => { window.fr = []; let last = window.clicked = performance.now(); (function f(t) { fr.push([t, t - last]); last = t; requestAnimationFrame(f); })(last); window.t0 = 0;
      if (asleep) { game.stage.cut(); game.travel('k25/coast', { from: 'k25', with: { asleep: true } }); return 1; }
      const b = [...document.querySelectorAll('button')].find(b => /Συνέχι/.test(b.textContent)); b.click(); return 1; }, 'sleep' in opt);
    await p.until(`game.name === '${place}' && game.mode === 'play'`, 40000); const curtain = await p.run(() => { t0 = performance.now(); return Math.round(t0 - clicked); });
    /* Continue puts him at his station, not where warp left him before the reload. */
    if ('bridge' in opt) await p.run(() => { game.warp(6, -44, Math.PI, .1); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true })); dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift', bubbles: true })); return 1; });
    await sleep(SECS * 1000);
    const fr = JSON.parse(await p.run(() => JSON.stringify(fr.map(([t, d]) => [t - t0, d])))), where = await p.run('game.name'), { profile } = await p.send('Profiler.stop'), nodes = new Map(profile.nodes.map(n => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    console.log(`\n${place}${where === place ? '' : ' → ' + where}`);
    if ('bridge' in opt && where === place) { bad++; console.log('  did not cross the bridge', await p.run('JSON.stringify([game.hero.x, game.hero.z, game.near("k25/plain")])')); }
    const lengths = fr.filter(([t]) => t >= 1000 && t < SECS * 1000).map(f => f[1]).sort((a, b) => a - b);
    console.log(`  curtain ${curtain} ms, median ${lengths[lengths.length >> 1]?.toFixed(1)} ms, worst ${lengths.at(-1)?.toFixed(1)} ms, ${card}`);
    for (let s = 0; s < SECS; s++) { const l = fr.filter(([t]) => t >= s * 1000 && t < s * 1000 + 1000).map(f => f[1]); if (!l.length) continue; if (s && l.length < 50) bad++; console.log(`  ${String(s).padStart(2)} s  ${String(l.length).padStart(3)} frames   longest ${Math.max(...l).toFixed(0).padStart(4)} ms`); }
    const label = n => { const { functionName: f, url, lineNumber: l } = n.callFrame; return `${f || '(no name)'} ${url.replace(/^.*?\/src\//, '').replace(/\?.*/, '')}:${l + 1}`; }, ours = id => { const l = new Set(); for (let n = id; n; n = up.get(n)) { const nd = nodes.get(n); if (nd.callFrame.url.includes('/src/')) l.add(label(nd)); } return l; };
    let at = profile.startTime / 1000, runs = [], cur = null; const end = profile.endTime / 1000;
    profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] / 1000; at += d; if (/^\((idle|program)\)/.test(nodes.get(id).callFrame.functionName)) { if (cur) runs.push(cur); cur = null; return; } cur ??= { from: at - d, ms: 0, by: new Map() }; cur.ms += d; for (const k of ours(id)) cur.by.set(k, (cur.by.get(k) ?? 0) + d); });
    /* the usual work of a frame is not what we look for */
    const late = runs.filter(r => r.ms > MOST && end - r.from < SECS * 1000 - 1000); bad += late.filter(r => r.ms > MOST * 2).length; console.log(`  ${late.length} stretches over ${MOST} ms after the first second${late.length ? ', the longest first' : ''}`);
    for (const r of late.sort((a, b) => b.ms - a.ms).slice(0, 14)) console.log(`   ${r.ms.toFixed(0).padStart(4)} ms at ${((r.from - end) / 1000 + SECS).toFixed(1)} s   ${[...r.by].sort((a, b) => b[1] - a[1]).filter(([k]) => !/ main\.js| engine\/view/.test(k)).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`).join('  ·  ')}`);
  } finally { await chrome.close(); }
}
await site.close(); process.exit(bad ? 1 : 0);

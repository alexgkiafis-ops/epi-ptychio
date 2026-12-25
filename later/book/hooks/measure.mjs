/* What the book costs a weak computer, on the built game: what comes over the net before and with the first opening, how long that takes, whether anything is drawn behind it, and
   what is left in memory after it was shut.   node measure.mjs <dist> [slow]   slow: a sixth of the speed, 1.6 Mbit/s, no graphics card */
import { launch, sleep } from 'HOME/study_project/.claude/worktrees/desk/tools/browser.mjs';
import { spawn } from 'node:child_process';
const [dist, how = ''] = process.argv.slice(2), slow = how === 'slow', port = 8900 + process.pid % 500, url = `http://127.0.0.1:${port}/`;
const server = spawn('python3', ['-I', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dist], { stdio: 'ignore' }); await sleep(600);
const chrome = await launch({ width: 1280, height: 720 });
try {
  const p = await chrome.page(url), { send } = p, get = s => p.run(s);
  await p.until('window.game && document.getElementById("ui").dataset.screen === "title"', 40000); await sleep(1500);
  const book = `performance.getEntriesByType('resource').filter(r => /\\/assets\\/(\\d\\d-|page|basic|looks|library|book)/.test(r.name)).map(r => r.name.split('/').pop())`;
  console.log('of the book before he opens it:', JSON.stringify(await get(book)));
  await get(`document.querySelector('.title .go').click()`); await sleep(1500); await get(`game.keep && 0`);
  const mem = async () => { await send('HeapProfiler.collectGarbage'); await sleep(200); await send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await send('Performance.getMetrics')).metrics.map(m => [m.name, m.value])); return { heap: +(m.JSHeapUsedSize / 2 ** 20).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners }; };
  await send('Performance.enable');
  /* The bag is his: as grandma gives it. */
  await get(`(() => { const t = document.querySelector('.tomekey'); return t && t.hidden; })()`);
  await get(`game.mem.told = true; game.mem.pack = true; 1`); await sleep(1200);
  const draws = `(() => { const c = game.view?.renderer?.info?.render?.frame; return c ?? null; })()`;
  const before = await mem(); if (slow) { await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200e3, uploadThroughput: 90e3 }); await send('Emulation.setCPUThrottlingRate', { rate: 6 }); }
  const lay = async at => { const t = Date.now(); await get(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', key: 'b', bubbles: true })); 1`); let paper = 0; for (;;) { if (!paper && await get(`!!document.querySelector('.tome-wait, .vivlio-desk')`)) paper = Date.now() - t; if (await get(`!!document.querySelector('.vivlio-desk .chapter') && !document.querySelector('.tome-wait')`)) break; if (Date.now() - t > 30000) throw Error('it does not open ' + p.logs.join(' ')); await sleep(20); } return [paper, Date.now() - t]; };
  const first = await lay(); console.log(`first opening: paper after ${first[0]} ms, the chapter after ${first[1]} ms`);
  const got = await get(`performance.getEntriesByType('resource').filter(r => r.startTime > performance.now() - ${first[1] + 400}).reduce((n, r) => n + r.encodedBodySize, 0)`); console.log(`it brought ${(got / 1024).toFixed(0)} KB (not packed)`);
  const f0 = await get(draws); await sleep(2000); const f1 = await get(draws); console.log(`frames drawn behind it in two seconds: ${f1 - f0}`);
  const open = await mem(); await get(`document.querySelector('.vivlio-desk .to-game').click()`); await sleep(1500); const after = await mem();
  const f2 = await get(draws); await sleep(1000); console.log(`and in one second after it was shut: ${await get(draws) - f2}`);
  const again = []; for (let i = 0; i < 6; i++) { again.push((await lay())[1]); await get(`document.querySelector('.vivlio-desk .to-game').click()`); await sleep(500); }
  await sleep(1500); const end = await mem();
  console.log(`opening it again: ${again.join(', ')} ms`); console.log('memory (MB, nodes, listeners): before', JSON.stringify(before), 'open', JSON.stringify(open), 'shut', JSON.stringify(after), 'after six more times', JSON.stringify(end)); console.log(p.logs.slice(0, 3).join('\n'));
} finally { await chrome.close(); server.kill(); }
process.exit(0);

/* The built game in real time, as a player has it: B in the yard, scroll, back, the village, B again: is the way back to the old chapter there, and what does the save remember?   node real.mjs <dist> */
import { launch, sleep } from 'HOME/study_project/.claude/worktrees/desk/tools/browser.mjs';
import { spawn } from 'node:child_process';
const [dist] = process.argv.slice(2), port = 8900 + process.pid % 500, url = `http://127.0.0.1:${port}/`;
const server = spawn('python3', ['-I', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dist], { stdio: 'ignore' }); await sleep(600);
const chrome = await launch({ width: 1280, height: 720 });
try {
  const p = await chrome.page(url), get = s => p.run(s), at = () => get(`(() => { for (const k of Object.keys(localStorage)) try { const b = JSON.parse(localStorage[k]).courses?.k25?.book; if (b) return JSON.stringify(b); } catch {} return 'none'; })()`), there = `!!document.querySelector('.vivlio-desk .chapter') && !document.querySelector('.tome-wait')`;
  await p.until('window.game && document.getElementById("ui").dataset.screen === "title"', 40000); await sleep(800); await get(`document.querySelector('.title .go').click()`); await sleep(1500);
  await get(`game.mem.told = true; game.mem.pack = true; 1`); await sleep(1100); await p.press('KeyB'); await p.until(there); await sleep(500);
  await get(`document.querySelector('.vivlio-desk').scrollTo(0, 1800)`); await sleep(2500); console.log('AT', await at());
  await p.press('Escape'); await sleep(500); console.log('closed by Escape:', await get(`!document.querySelector('.vivlio-desk') && game.mode`)); await p.press('KeyB'); await p.until(there); await sleep(600); console.log('B again in the same place, scrolled:', await get(`document.querySelector('.vivlio-desk .chapter').dataset.id + ' ' + document.querySelector('.vivlio-desk').scrollTop`)); await p.press('Escape'); await sleep(300);
  await get(`game.travel('k25/coast'); 1`); await p.until(`game.name === 'k25/coast' && game.mode !== 'travel'`, 30000); await sleep(4000); console.log('mode in the village', await get('game.mode')); await p.press('KeyB'); await p.until(there); await sleep(900);
  console.log('AT', await at()); console.log('LEFT', await get(`document.querySelector('.left-off')?.textContent ?? 'none'`), await get(`document.querySelector('.vivlio-desk .chapter').dataset.id`)); await p.shot(process.argv[3] ?? '/dev/null'); console.log(p.logs.slice(0, 4).join('\n'));
} finally { await chrome.close(); server.kill(); }
process.exit(0);

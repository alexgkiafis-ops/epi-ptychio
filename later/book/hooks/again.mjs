/* What the two testers found, on the built game in real time.   node again.mjs <dist> <pictures> [phone] */
import { launch, sleep } from 'HOME/study_project/.claude/worktrees/desk/tools/browser.mjs';
import { spawn } from 'node:child_process';
const [dist, out, phone] = process.argv.slice(2), port = 8900 + process.pid % 500, url = `http://127.0.0.1:${port}/`;
const server = spawn('python3', ['-I', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dist], { stdio: 'ignore' }); await sleep(600);
const chrome = await launch(phone ? { width: 390, height: 844, phone: true } : { width: 1280, height: 720 });
const ok = (what, yes, more = '') => console.log(`${yes ? 'ok  ' : 'BAD '} ${what}${yes ? '' : ' · ' + more}`);
try {
  const p = await chrome.page(url), get = s => p.run(s), there = `!!document.querySelector('.vivlio-desk .running') && !document.querySelector('.tome-wait')`, at = () => get(`document.querySelector('.vivlio-desk .chapter')?.dataset.id ?? 'the cover'`), y = () => get(`Math.round(document.querySelector('.vivlio-desk').scrollTop)`);
  const press = phone ? () => get(`(() => { const b = document.querySelector('.tomekey'), r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: r.x + 9, clientY: r.y + 9 })); })()`) : () => p.press('KeyB'), shut = () => phone ? get('history.back()') : p.press('Escape'), lay = async () => { await press(); await p.until(there); await sleep(250); }, gone = async () => { await shut(); await p.until(`!document.querySelector('.vivlio-desk')`); await sleep(150); };
  await p.until('window.game && document.getElementById("ui").dataset.screen === "title"', 40000); await sleep(700);
  if (!phone) { await p.press('KeyB'); await p.until(there); ok('B on the start screen', true); ok('its first chapter is not the test one', !await get(`/Δοκιμή/.test(document.querySelector('.vivlio-desk').innerText)`)); await gone(); }
  await get(`document.querySelector('.title .go').click()`); await sleep(1500); await get(`game.mem.told = true; game.mem.pack = true; 1`); await sleep(1100);
  await lay(); ok('first time in the yard: chapter 1', await at() === 'exam', await at()); await p.shot(`${out}/1.png`); await gone();
  await lay(); ok('shut at once and opened again: chapter 1', await at() === 'exam', await at()); await get(`document.querySelector('.vivlio-desk').scrollTo(0, 2345)`); await sleep(400); const was = await y(); await gone();
  await lay(); await sleep(300); ok('the exact line again', Math.abs(await y() - was) < 4 && await at() === 'exam', `${was} → ${await y()} ${await at()}`); await sleep(1200); await gone(); await sleep(1500);
  await get('location.reload()'); await sleep(1500); await p.until('window.game && document.getElementById("ui").dataset.screen === "title"', 40000); await sleep(700); await get(`document.querySelector('.title .go').click()`); await sleep(2500);
  await lay(); ok('after a reload: chapter 1, further down', await at() === 'exam' && await y() > 300, `${await at()} ${await y()}`); await gone();
  await get(`game.travel('k25/coast'); 1`); await p.until(`game.name === 'k25/coast' && game.mode !== 'travel'`, 30000); await sleep(3500);
  await lay(); ok('a new place: its own chapter', await at() === 'automata', await at()); ok('with the way back', await get(`/Είχες μείνει στο 1/.test(document.querySelector('.left-off')?.textContent ?? '')`)); await p.shot(`${out}/2.png`); await gone();
  await lay(); ok('and again: the same chapter', await at() === 'automata', await at()); await get(`document.querySelector('.vivlio-desk .find').click()`); await sleep(500); await p.shot(`${out}/3.png`); if (p.logs.length) console.log(p.logs.slice(0, 4).join('\n'));
} catch (e) { console.log('BAD  it broke: ' + e.message.slice(0, 300)); } finally { await chrome.close(); server.kill(); }
process.exit(0);

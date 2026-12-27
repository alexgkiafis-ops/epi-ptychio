/* What Esc does in a real Firefox: «in firefox when I am in menu and I press esc menu closes and opens again immediately» (28/12/2026). There an Esc lets the mouse go as it comes up, and a mouse that got away means
   «pause»: so whatever Esc shuts must not bring the menu. The same without a browser: test/input.test.js. */
import { serve } from '../browser.mjs';
import { firefox, launch } from '../firefox.mjs';

if (!firefox()) { console.log('      there is no Firefox on this computer: nothing was looked at'); process.exit(0); }
const sleep = ms => new Promise(r => setTimeout(r, ms)), site = await serve(), fox = await launch(); let bad = 0;
const ok = (label, good, detail = '') => { if (!good) bad++; console.log(`${good ? '  ok ' : 'FAIL '} ${label}${good ? '' : ': ' + JSON.stringify(detail)}`); };
try {
  const p = await fox.page(site.url), now = () => p.run('({ mode: game.mode, caught: !!document.pointerLockElement, chat: !!game.ui.chat.writing, seen })');
  await p.until("!!window.game && !!document.querySelector('.title .go') && getComputedStyle(document.querySelector('.title .go')).visibility !== 'hidden'", 60000); await sleep(400);
  await p.run("(() => { window.seen = []; const put = w => seen.push(w + ' ' + game.mode); document.addEventListener('pointerlockchange', () => put(document.pointerLockElement ? 'caught' : 'let go')); document.addEventListener('pointerlockerror', () => put('refused')); })()");
  await p.click(...await p.run("(() => { const r = document.querySelector('.title .go').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()"));
  await p.until("game.mode === 'play'", 40000); await p.until('!!document.pointerLockElement', 5000).catch(() => {});
  /** He plays, with the mouse caught by a press of it. */
  const play = async () => { if (await p.run('game.mode') === 'menu') { await p.hit('p', 'KeyP', 40); await p.until("game.mode === 'play'", 4000); } if (!await p.run('!!document.pointerLockElement')) { await p.click(640, 300); await p.until('!!document.pointerLockElement', 4000); } await p.run('void (seen.length = 0)'); };
  const esc = async (ms = 90) => { await p.hit('Escape', 'Escape', ms); await sleep(350); return now(); };
  for (const ms of [40, 90, 700]) {
    await play(); let n = await esc(70); ok('Esc while he plays opens the menu and lets the mouse go', n.mode === 'menu' && !n.caught, n);
    n = await esc(ms); ok(`Esc in the menu, held for ${ms} ms, shuts it, and the mouse is caught again`, n.mode === 'play' && n.caught, n);
  }
  await play(); await p.run('void game.ui.chat.with(1)'); await p.hit('/', 'Slash'); await p.until('!!game.ui.chat.writing', 4000);
  { const n = await esc(); ok('Esc shuts the chat, and no menu comes', !n.chat && n.mode === 'play' && n.caught, n); await p.run('void game.ui.chat.with(null)'); }
  for (const [key, code, what] of [['n', 'KeyN', 'the notebook'], ['l', 'KeyL', 'the page of what was said']]) {
    await play(); await p.hit(key, code); await p.until("game.mode === 'menu'", 4000); await sleep(250); const n = await esc(); ok(`Esc shuts ${what}, and no menu comes`, n.mode === 'play' && n.caught, n);
  }
  await play(); await p.run("import('/src/content/bag.js').then(m => void m.takeBag(game))"); await sleep(300); await p.hit('b', 'KeyB'); await p.until('game.lap.on', 6000); await p.run('void game.lap.skip()'); await p.until("document.getElementById('ui').dataset.lap === 'open'", 20000); await sleep(300);
  await p.hit('Escape', 'Escape', 60); await sleep(120); await p.hit('Escape', 'Escape', 60); await p.until("game.mode !== 'read'", 6000); await sleep(400); { const n = await now(); ok('two quick ones shut the book and skip the way back, and no menu comes', n.mode === 'play', n); }
  await play(); await p.hit('Escape', 'Escape', 60); await sleep(200); await p.hit('Escape', 'Escape', 60); await sleep(80); const n = await esc(60); ok('three quick ones leave him in the menu', n.mode === 'menu' && !n.caught, n);
} catch (e) { bad++; console.log('FAIL ', e.message ?? e); }
await fox.close(); await site.close(); process.exit(bad ? 1 : 0);

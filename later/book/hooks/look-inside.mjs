/* From the title: the book over it; the door without the bag; grandma; the slip; B in the yard; the same spot again; B in the village; the back button. */
export default async p => {
  const ok = (what, yes, more = '') => console.log(`${yes ? 'ok  ' : 'BAD '} ${what} ${yes ? '' : more}`), get = s => p.run(s), until = async (s, secs = 12) => { for (let t = 0; t < secs; t += .25) { if (await get(s)) return true; await new Promise(r => setTimeout(r, 250)); } return false; };
  const there = `!!document.querySelector('.vivlio-desk .running') && !document.querySelector('.tome-wait')`, sleep = ms => new Promise(r => setTimeout(r, ms));
  ok('nothing of the book is there before he opens it', await get(`!performance.getEntriesByType('resource').some(r => /src\\/book\\/page\\.js|courses\\/k25\\/book\\/\\d/.test(r.name))`));
  await get(`document.querySelector('.title .read').click()`); ok('from the title it lies over the game', await until(there)); ok('and the address is the same', await get(`location.pathname === '/'`)); await sleep(300); await p.shot('01-title-book');
  await get(`history.back()`); ok('the back button shuts it', await until(`!document.querySelector('.vivlio-desk')`)); ok('and the start screen is there', await get(`document.getElementById('ui').dataset.screen === 'title'`));
  await p.begin(); await p.wait(.4); ok('no little book without the bag', await get(`document.querySelector('.tomekey').hidden`));
  await p.go(5, -7.8, { near: .4 }); await p.walk(0, 1, .4).catch(() => {}); await p.wait(.9); await p.shot('02-call'); await p.read(); await p.wait(.8);
  await p.use('granny'); await p.read(); await p.wait(1.2); await sleep(600); await p.shot('03-slip'); ok('the little book is there', await get(`!document.querySelector('.tomekey').hidden`));
  const at = await get(`JSON.stringify([game.hero.x, game.hero.z, game.hero.yaw, game.time])`);
  if (await get(`document.getElementById('ui').dataset.hands === 'touch'`)) await get(`(() => { const b = document.querySelector('.tomekey'), r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: r.x + 9, clientY: r.y + 9 })); })()`); else await p.key('KeyB');
  await sleep(60); await p.shot('04-first-moment'); ok('B opens it in the yard', await until(there)); await sleep(400); await p.shot('05-yard-book'); await sleep(1200);
  ok('at chapter 1', await get(`document.querySelector('.vivlio-desk .chapter')?.dataset.id === 'exam'`), await get(`document.querySelector('.vivlio-desk .chapter')?.dataset.id`)); ok('the game holds still and is not drawn', await get(`game.held && game.mode === 'menu'`));
  await get(`document.querySelector('.vivlio-desk .to-game').click()`); await sleep(300); ok('back at once, at the same spot in the same moment', await get(`!document.querySelector('.vivlio-desk') && game.mode === 'play'`));
  const now = JSON.parse(await get(`JSON.stringify([game.hero.x, game.hero.z, game.hero.yaw, game.time])`)), was = JSON.parse(at); ok('  measured', Math.hypot(now[0] - was[0], now[1] - was[1]) < .05 && now[3] - was[3] < 1, JSON.stringify([was, now]));
  await p.travel('k25/coast'); await p.wait(2.5); await p.read().catch(() => {}); await p.key('KeyB'); ok('B in the village', await until(there)); await sleep(400);
  ok('at the chapter on automata', await get(`document.querySelector('.vivlio-desk .chapter')?.dataset.id === 'automata'`)); ok('with the way back to where he was reading', await get(`/Είχες μείνει στο 1/.test(document.querySelector('.left-off')?.textContent ?? '')`)); await p.shot('06-village-book');
  await get(`history.back()`); await sleep(400); ok('the back button of a phone goes back into the game', await get(`!document.querySelector('.vivlio-desk') && game.mode === 'play' && game.name === 'k25/coast'`));
  await get(`game.pause()`); await sleep(200); await p.shot('07-pause');
};

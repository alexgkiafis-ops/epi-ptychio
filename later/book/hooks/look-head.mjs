export default async p => {
  const get = s => p.run(s), sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (s, secs = 20) => { for (let t = 0; t < secs; t += .25) { if (await get(s)) return true; await sleep(250); } return false; }, there = `!!document.querySelector('.vivlio-desk .running') && !document.querySelector('.tome-wait')`;
  await p.begin(); await p.wait(.3); await get(`game.mem.pack = true; 1`); await sleep(900); await p.shot('1-yard');
  await get(`(() => { const b = document.querySelector('.tomekey'), r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: r.x + 9, clientY: r.y + 9 })); })()`);
  await until(there); await sleep(500); await p.shot('2-top');
  await get(`document.querySelector('.vivlio-desk').scrollTo(0, 2600)`); await sleep(1300); await p.shot('3-down'); await get(`document.querySelector('.vivlio-desk #ends-b')?.scrollIntoView({ block: 'center' })`); await sleep(900); await p.shot('4-figure');
  await get(`document.querySelector('.vivlio-desk .theme').click()`); await sleep(400); await p.shot('5-dark'); await get(`document.querySelector('.vivlio-desk .theme').click()`);
  await get(`history.back()`); await sleep(400); await p.travel('k25/coast'); await p.wait(1); await get(`(() => { const b = document.querySelector('.tomekey'), r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: r.x + 9, clientY: r.y + 9 })); })()`);
  await until(there); await sleep(500); await p.shot('6-village'); console.log('LEFT', await get(`document.querySelector('.left-off')?.textContent ?? 'none'`));
};

/* The cuckoo, by key and with one finger. Run with tools/play.mjs, also with --phone --size=390x844.
   --mess waits for help, misses a ring and burns a tray. --loops tries bad loops and extra rings. --sides checks the board and both sides of the clock. */
export default async p => {
  await p.begin(); await p.travel('trials'); await p.read(); p.still = true;
  const { x, z } = await p.run('game.place.probe.all.find(t => t.line.id === "cuckoo").line');
  await p.warp(x, z + 8.6, 180);
  await p.until('!!game.place.probe.all.find(t => t.line.id === "cuckoo").trial', 15);
  await p.run('window.bird = game.place.probe.all.find(t => t.line.id === "cuckoo").trial.probe; true');
  const mess = 'mess' in p.options, loops = 'loops' in p.options;
  const state = () => p.run('bird.state');
  async function shot(name) {
    if (mess && !'outside dough early shows example coal waits west south out raw too-soon count knocks asleep ajar slit held-gold shrug no-ring black restart'.split(' ').includes(name)) return;
    if (loops && !'loop help together elsewhere pull timely saved islands went led wound blond pull1 pull2 full'.split(' ').includes(name)) return;
    const s = await state(); console.log(name, s.mode, s.phase, s.light, s.line); await p.shot(name);
  }
  const wait = (phase, n = 0, t = 0) => p.until(`bird.state.phase === '${phase}' && bird.state.clacks >= ${n} && bird.state.elapsed >= ${t}`, 30);
  async function pause(name) {
    if (p.phone) await p.click('.halt'); else await p.key('Escape');
    await new Promise(done => setTimeout(done, 350));   /* The menu slides in while the world stands still. */
    if (name) await shot(name);
    await p.click('.pause .go');
  }
  const call = () => p.phone ? p.click('.cuckoo .do') : p.key('KeyE');
  await p.wait(.6); await shot('square');
  if (mess) { await wait('burn', 3, 1); await shot('outside'); }
  await p.go(x, z + 5.2); await wait('start', 0, .35); await shot('start');
  p.ok('no call yet', !(await state()).button);
  await wait('bake', 0, 1); await shot('eyes');
  if ('sides' in p.options) {
    async function beside(name, a, b, near = .35, jump = false) {
      await p.go(x + a, z + b, { near }); await p.wait(.18);
      if (jump) { await p.jump(); await p.wait(.12); }
      const spot = await p.run('game.spot?.id');
      p.ok(name, jump ? ['cuckoo-box', 'cuckoo-dial'].includes(spot) : !spot, spot);
      await shot(name);
    }
    await beside('board', -3.64, -3.7); await beside('oven', -.94, -3.7);
    await wait('bake', 2); await call(); await p.go(x, z + 5.2); await wait('door', 0, 1); await shot('enter');
    await beside('sill-door', -1.26, -3.75); await beside('board-door', -3.64, -3.7);
    await beside('west-jump', 3.03, -4.46, .22, true); await p.wait(.9);
    await beside('south-jump', 5.23, -2.63, .22, true);
    if (p.phone) await p.click('.prompt'); else await p.act();
    await wait('bake', 0, 1); p.ok('in the dark', (await state()).dark); return;
  }
  if (mess) {
    await p.go(x, z + 8); await p.go(x, z + 5.1); await wait('bake', 0, .7);
    await call(); await wait('result', 0, .5); await shot('dough');
    p.ok('between trays', !(await state()).button); await wait('bake', 1); await p.wait(.6); await call(); await wait('result', 1, .6); await shot('early');
    await wait('bake', 1); await p.wait(.7); await shot('shows'); p.ok('watch', !(await state()).button); await wait('result', 2, .5); await shot('example');
    await wait('result', 3, .7); await shot('coal'); await wait('wait', 2, 1.4); await shot('waits');
  } else {
    await wait('bake', 1); await p.wait(.55); await shot('half');
    await wait('bake', 2); await p.wait(.55); await shot('gold');
  }
  await call(); await wait('run', 2, .43); await shot('runs'); await wait('result', 2, .4); await shot('sill');
  await wait('door', 0, 1); await shot('enter');
  async function tap(point) {
    const pos = await p.run(({ x, y = 0, z }) => {
      const cam = game.view.camera, v = cam.position.clone().set(x, y, z).project(cam);
      return [(1 + v.x) * innerWidth / 2, (1 - v.y) * innerHeight / 2];
    }, point);
    await p.click(pos);
  }
  async function use(id, point) {
    if (p.phone) { await tap(point); return; }
    await p.go(point.x, point.z, { near: .38 }); await p.wait(.2);
    const here = await p.run('game.spot?.id');
    p.ok('E at ' + id, here === id || here === id.replace(/-a$/, '-take'), here);
    await p.act();
  }
  const up = () => use('cuckoo-dial', { x: x + 5.2, z: z - (p.phone ? 4.2 : 3.1), y: 1.15 });
  const point = (id, arrow) => p.run((id, a) => ({ ...bird.D.where(a ? { socket: [id, 'a'] } : { state: id }), y: .13 }), id, arrow);
  const on = async (id, arrow = false, mark = false) => use('cuckoo-' + id + (arrow ? '-a' : mark ? '-final' : ''), await point(id, arrow));
  const take = async id => { await on(id, true); await p.until('!!bird.D.held'); await p.wait(.53); };
  const lay = async id => { await on(id); await p.until('!bird.D.held'); };
  const act = (key = 'KeyT') => p.phone ? p.click('.cuckoo .do') : p.key(key);
  async function mark(id) {
    const marked = "bird.D.machine.finals.includes('" + id + "')", before = await p.run(marked);
    await on(id, false, true); await p.until(marked + ' !== ' + before); await p.wait(.6);
  }
  if (mess) {
    await p.go(x + 3.15, z - 4.46); await shot('west');
    await p.go(x + 5.2, z - 3); await shot('south');
  }
  await up(); await wait('hop', 0, .17); await shot('hop');
  await wait('bake', 0, 1.2); await shot('dark');
  await p.state();
  if (mess) {
    await p.walk(0, -1, .52); await wait('door', 0, 1); await shot('out');
    await up(); await wait('bake', 0, .8); await call(); await wait('result', 0, .4); await shot('raw');
    await wait('bake', 1); await p.wait(.48); await call(); await wait('result', 1, .5); await shot('too-soon');
    await wait('advice', 0, .6); await shot('count');
    await wait('run', 3, .35); await shot('knocks'); await wait('result', 3, .5); await shot('asleep');
    p.ok('two knocks', (await p.state()).sounds.knock === 2);
    await wait('advice', 0, .6); await shot('ajar'); await wait('bake', 1); await p.wait(.6); await shot('slit');
    await wait('result', 3, .5); await wait('wait', 2, 12); await shot('held-gold');
  } else {
    await wait('bake', 1); await shot('clack');
    if (!loops) await pause('pause');
    await wait('bake', 2); await p.wait(.36);
  }
  async function step() { await call(); await p.wait(.2); await p.walk(0, -1, .52); await wait('result', 2, .5); }
  await step(); await shot('one');
  const first = (await p.state()).sounds;
  if (!mess) p.ok('two clacks, one coo and the door', first.clack === 2 && first.coo === 1 && first.flap === 1, JSON.stringify(first));
  await wait('door', 0, 1); await shot('climbed-out');
  p.ok('the first tray stays', (await state()).ears === 1);
  await up(); await wait('bake', 2); await p.wait(.36); await step(); await shot('two');
  await wait('chain', 0, 1.7); await shot('why');
  await wait('wind', 0, .58); await shot('fall');
  await wait('prepare', 0, .25); await shot('stand');
  await wait('bake', 0, .8); await shot('guard');
  await wait('cut', 1, .8); await shot('cut');
  await take('p0'); await shot('held');
  await act('KeyQ'); await p.wait(.65); p.ok('cancelled', !(await state()).held);
  if (loops) {
    await take('p0'); await lay('p0'); await wait('edit', 2, .5); await shot('loop');
    await act(); await wait('again'); await wait('edit', 3, 1.8); await shot('help');
    await act(); await wait('again'); await wait('edit', 3, 1.8); await shot('together');
  }
  await take('p0'); await lay('p1');
  if (loops) { await act(); await wait('wind'); }
  await wait('bake', 1, .42); await shot('first');
  await wait('cut', 2, .85); await shot('stuck');
  await take('p1'); await lay('p2');
  await wait('ring', 2, .66); await shot('silent');
  if (loops) {
    await mark('p1'); await shot('elsewhere'); await mark('p1');
    await wait('cut', 1, .6); await mark('p2');
    const chain = { x: x + 4.23, z: z - 3.36, y: .45 };
    const pull = async () => { await use('cuckoo-chain', chain); await wait('wind', 0, .3); };
    await pull(); await shot('pull'); await wait('next', 2, .5); await shot('timely');
    await wait('cut', 1, .6); await take('p2'); await lay('p0'); await wait('edit', 2, .6);
    const text = () => p.run('bird.D.text()'), saved = await text();
    await take('p2'); await p.go(x, z + 8); await p.go(x, z + 4); await wait('edit', 0, 1);
    p.ok('still red and restored', (await state()).red && await text() === saved); await shot('saved');
    await take('p2'); await act('KeyQ'); await p.wait(.65); p.ok('Q restores', await text() === saved);
    await take('p0');
    await pause(); await p.wait(.65); p.ok('menu restores', await text() === saved);
    await take('p0'); await lay('p0'); await p.wait(.8); await shot('islands');
    p.ok('everything stays', await p.run('bird.D.laid.length === 3 && bird.D.machine.moves.length === 3 && bird.D.machine.finals.length === 1'));
    await take('p0'); await lay('p1'); await act(); await wait('again'); await wait('edit', 3, 1.8); await shot('went');
    await act(); await wait('again'); await wait('edit', 3, 1.8); await shot('led');
    await take('p2'); await lay('p1'); await p.wait(.6);
    for (const [id, k, picture] of [['p0', 0, 'wound'], ['p1', 1, 'blond']]) {
      await mark(id); await act(); await wait('wrong', k, .6); await shot(picture); await wait('edit'); await mark(id);
    }
    await act(); await wait('win');
    await p.go(chain.x, chain.z); await wait('bake', 1); await pull(); await shot('pull1');
    await wait('bake'); await wait('run', 2); await pull(); await shot('pull2');
    await wait('bake'); await up(); await p.until('bird.state.line.startsWith("Έχει")'); await shot('full'); return;
  }
  if (mess) {
    await wait('next', 2, .55); await shot('shrug'); await wait('cut', 1, .65);
    await take('p2'); await lay('p1'); await wait('edit', 2, .5); await shot('no-ring');
    await act(); await wait('wrong', 3, .6); await shot('black'); await wait('edit');
  }
  if (!mess) {
    await on('p2', false, true); await wait('next', 2, .55); await shot('calls');
    await wait('cut', 1, .88); await shot('third');
    await take('p2'); await lay('p0'); await wait('bake', 1, .52); await shot('back');
    await wait('wrong', 2, .73); await shot('miss');
    await wait('edit', 2, .54); await shot('red');
    p.ok('third arrow red', (await state()).red?.blame.arrow[0] === 'p2');
    await take('p2'); await lay('p1'); await p.wait(.85); await shot('fixed');
  } else await mark('p2');
  await act(); await wait('wind', 0, .38); await shot('again');
  await wait('bake', 1, .68); await shot('alone');
  await wait('run', 2, .46); await shot('cuckoo');
  await wait('result', 2, .54); await shot('gold1');
  await wait('win', 2, .54); await shot('gold2');
  await wait('bake', 0, 1.1); await shot('win');
  p.ok('the clock works', (await state()).won);
  if (!mess) {
    await p.go(x, z + 8); await p.go(x, z + 4); await wait('bake', 0, 1.6); await shot('return');
    await use('cuckoo-maker', { x: x - 3.84, z: z - 3.86, y: 1 });
    await wait('edit', 0, .5); await shot('recipe');
    await act(); await wait('wrong', 2, .6); await shot('pale'); await wait('edit', 2, .5); await shot('extra');
    await mark('p2'); await take('p2'); await lay('p3'); await p.wait(.8); await shot('four');
    await take('p3'); await lay('p1'); await mark('p3'); await shot('ready');
    await act();
    for (let k = 0; k < 3; k++) { await wait('bake', k, .65); await shot('bread-' + k); }
    await wait('run', 3, .5); await shot('bread-3'); await wait('win', 3, .55); await shot('bread');
    p.ok('bread', (await state()).won && (await state()).n === 3);
  }
  await act('KeyR'); await wait('bake', 0, 1); await shot('restart');
  p.ok('fresh', !(await state()).eyes && await p.run('bird.D.laid.length === 1'));
};

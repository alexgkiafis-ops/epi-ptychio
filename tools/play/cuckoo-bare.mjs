/* The cuckoo, by key and with one finger. Run with tools/play.mjs, also with --phone --size=390x844.
   --mess takes the long way round and leaves in each part. --loops tries closing too soon, too many rings, and no call at all. */
export default async p => {
  await p.begin(); await p.travel('trials'); await p.read(); p.still = true;
  await p.until('!!game.place.probe.all.find(t => t.line.id === "cuckoo").trial', 15);
  const { x, z } = await p.run(() => {
    const t = game.place.probe.all.find(t => t.line.id === 'cuckoo'); window.bird = t.trial.probe;
    return { x: t.line.x, z: t.line.z };
  });
  const mess = 'mess' in p.options, loops = 'loops' in p.options;
  const state = () => p.run('bird.state'), shot = async name => { const s = await state(); console.log(name, s.mode, s.phase, s.light, s.line); await p.shot(name); };
  const wait = (phase, n = 0, t = 0) => p.until(`bird.state.phase === '${phase}' && bird.state.clacks >= ${n} && bird.state.elapsed >= ${t}`, 30);
  const call = () => p.phone ? p.click('.cuckoo .do') : p.key('KeyE');
  await p.warp(x, z + 8.6, 180); await p.wait(.6); await shot('square');
  if (mess) { await wait('burn', 3, 1); await shot('outside'); }
  await p.go(x, z + 5.2); await wait('bake', 0, 1); await shot('eyes');
  if (mess) {
    await p.go(x, z + 8); await p.go(x, z + 5.1); await wait('bake', 0, .7);
    await call(); await call(); await wait('result', 0, .5); await shot('dough');
    await call(); await shot('busy'); await wait('bake', 1); await p.wait(.6); await call(); await wait('result', 1, .6); await shot('early');
    await wait('bake', 1); await p.wait(.7); await shot('shows'); await wait('result', 2, .5); await shot('example');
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
    p.ok('E at ' + id, await p.run('game.spot?.id') === id, await p.run('game.spot?.id'));
    await p.act();
  }
  const up = () => use('cuckoo-box', { x: x + 5.2, z: z - 3.2, y: 1.15 });
  const point = (id, arrow) => p.run((id, a) => ({ ...bird.D.where(a ? { socket: [id, 'a'] } : { state: id }), y: .13 }), id, arrow);
  const on = async (id, arrow = false, mark = false) => use('cuckoo-' + id + (arrow ? '-a' : mark ? '-final' : ''), await point(id, arrow));
  const take = async id => { await on(id, true); await p.until('!!bird.D.held'); };
  const lay = async id => { await on(id); await p.until('!bird.D.held'); };
  const act = (key = 'KeyT') => p.phone ? p.click('.cuckoo .do') : p.key(key);
  if (mess) {
    await use('cuckoo-maker', { x: x - 1.12, z: z - 4.13, y: 1.2 });
    await p.until('bird.state.line.startsWith("Το κουτί")', 8); await shot('maker');
  }
  await up(); await wait('bake', 0, 1.2); await shot('dark');
  await p.state();   /* Start listening when the door is shut. */
  await wait('bake', 2); await p.wait(.36); await call(); await wait('result', 2, .5); await shot('one');
  const first = (await p.state()).sounds;
  p.ok('two clacks, one coo and the door', first.clack === 2 && first.coo === 1 && first.flap === 1, JSON.stringify(first));
  await wait('bake', 1); await p.wait(.48); await call(); await wait('result', 1, .5); await shot('too-soon');
  p.ok('the first tray stays', (await state()).ears === 1);
  if (mess) {
    await wait('bake', 0, .8); await call(); await wait('result', 0, .4); await shot('raw');
    await wait('advice', 0, .6); await shot('count');
    await wait('run', 3, .35); await shot('knocks'); await wait('result', 3, .5); await shot('asleep');
    p.ok('two knocks', (await p.state()).sounds.knock === 2);
    await wait('advice', 0, .6); await shot('ajar'); await wait('bake', 1); await p.wait(.6); await shot('slit');
    await p.walk(0, -1, .52); await wait('door', 0, 1);
    await shot('climbed-out'); await p.go(x, z + 8); await p.go(x, z + 4); await wait('door', 0, 1); await up();
    p.ok('still one', (await state()).ears === 1);
  }
  await wait('bake', 2); await p.wait(.36); await call(); await wait('result', 2, .4); await shot('two');
  await wait('chain', 0, 1.7); await shot('why');
  await wait('wind', 0, .35); await shot('fall');
  await wait('stand', 0, 1.3); await shot('stand');
  const start = await point('p0');
  if (p.phone) await tap(start); else await p.go(start.x, start.z);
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
  if (loops) await wait('wind');
  await wait('bake', 1, .42); await shot('first');
  await wait('cut', 2, .85); await shot('stuck');
  await take('p1'); await lay('p2');
  if (loops) {
    await wait('next', 2, .55); await on('p2', false, true);
    await wait('cut', 1, .6); await take('p2'); await lay('p2'); await wait('edit', 1, .6); await shot('same');
    await take('p2'); await lay('p1'); await p.wait(.8);
    for (const [id, n, title] of [['p0', 0, 'wound'], ['p1', 1, 'blond'], ['p2', 3, 'black']]) {
      await on(id, false, true); await p.wait(2.2); await act(); await wait('again'); await wait('edit', n, .7); await shot(title);
      p.ok(title, (await state()).clacks === n);
      await on(id, false, true); await p.wait(2.2);
    }
    await act(); await wait('win'); return;
  }
  await wait('ring', 2, .66); await shot('silent');
  if (mess) {
    await wait('next', 2, .55); await shot('shrug'); await wait('cut', 1, .65);
    await take('p2'); await lay('p1'); await wait('edit', 2, .5); await shot('no-ring');
    await on('p2', false, true); await p.wait(2); await take('p1');
    await p.go(x, z + 8); await p.wait(.5); await p.go(x, z + 4); await wait('sleep', 0, 1); await shot('return');
    p.ok('the lifted arrow is back', await p.run('!bird.D.held && bird.D.machine.moves.length === 3'));
    const pull = () => use('cuckoo-chain', { x: x + 4.2, z: z - 3.32, y: .53 });
    await pull(); await wait('stand', 0, 1.1); await shot('saved'); await act(); await wait('again'); await wait('bake', 1); await pull(); await wait('wind', 0, .4); await shot('pull');
    await wait('compare'); await wait('win'); await wait('bake', 1); await pull(); await wait('result', 3, .5); await shot('cost');
    await up(); await p.wait(.7); await shot('full'); return;
  }
  await on('p2', false, true); await wait('next', 2, .55); await shot('calls');
  await wait('cut', 1, .88); await shot('third');
  await take('p2'); await lay('p0'); await wait('bake', 1, .52); await shot('back');
  await wait('wrong', 2, .73); await shot('miss');
  await wait('edit', 2, .54); await shot('red');
  p.ok('third arrow red', (await state()).red?.blame.arrow[0] === 'p2');
  await take('p2'); await lay('p1'); await p.wait(.85); await shot('fixed');
  await act(); await wait('wind', 0, .38); await shot('again');
  await wait('bake', 1, .68); await shot('alone');
  await wait('run', 2, .46); await shot('cuckoo');
  await wait('result', 2, .54); await shot('gold1');
  await wait('win', 2, .54); await shot('gold2');
  await wait('bake', 0, 1.1); await shot('win');
  const sounds = (await p.state()).sounds;
  p.ok('wind, three broken ends and a calling clock', sounds.wind >= 2 && sounds.stuck === 3 && sounds.cuckoo >= 3, JSON.stringify(sounds));
  p.ok('the clock works', (await state()).won);
  await act('KeyR'); await wait('bake', 0, 1); await shot('restart');
  p.ok('fresh', !(await state()).eyes && await p.run('bird.D.laid.length === 1'));
};

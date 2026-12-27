/* The cuckoo, by key and with one finger. Run with tools/play.mjs, also with --phone --size=390x844.
   --last checks the prompts on the rims, the interrupted tray and both recipes, including an early call with a cut still ahead.
   --repeat burns three trays in the dark, misses three calls and burns three more while the maker draws.
   --mess waits for help, misses a ring and burns a tray. --loops tries bad loops and extra rings. --sides checks the board and both sides of the clock. */
import { again } from '../../src/trials/again.js';
import { AGAIN, GO, KEYS, NAMES, SAY } from '../../src/trials/cuckoo/words.js';

export default async p => {
  await p.begin(); await p.travel('trials'); await p.read(); p.still = true;
  const { x, z } = await p.run('game.place.probe.all.find(t => t.line.id === "cuckoo").line');
  await p.warp(x, z + 8.6, 180);
  await p.until('!!game.place.probe.all.find(t => t.line.id === "cuckoo").trial', 15);
  await p.run('window.bird = game.place.probe.all.find(t => t.line.id === "cuckoo").trial.probe; true');
  const said = again(AGAIN), repeat = 'repeat' in p.options, mess = 'mess' in p.options, loops = 'loops' in p.options || repeat;
  const last = 'last' in p.options;
  const state = () => p.run('bird.state');
  async function shot(name) {
    if (last && !'sill two fall wound watch guard broken broken-2 cut held first stuck quiet silent edge calls zero third return-arrow back miss red lift repair fixed second gold2 memory win loaves loaves-2 four pale extra ready timely fourth resume bread-0 bread-1 bread-2 bread bread-2-end exit sign'.split(' ').includes(name)) return;
    if (mess && !'outside burnt dough early shows example next coal waits offered west south out raw too-soon count knocks asleep ajar slit held-gold shrug no-ring black restart'.split(' ').includes(name)) return;
    if (repeat && !/^(burn-|silent-|coal-|draw-|watching)/.test(name)) return;
    if (loops && !repeat && !'explain loop help together elsewhere pull timely saved islands went led before blond pull1 pull2 full'.split(' ').includes(name)) return;
    const s = await state(), shout = { stuck: SAY.stuck[0], burnt: SAY.burns, shows: SAY.blond, example: SAY.gold, pull: SAY.pull, timely: SAY.timely, pull1: SAY.pull, pull2: SAY.pull }[name];
    if (shout) p.ok('one shout at work', !s.talking && s.line === said(shout), s.line);
    /* Measure the type the reader sees. The same sentence can take twice as many lines on another screen. */
    if (s.line && name !== 'pause') p.ok('room for his words', await p.run(() => {
      const box = document.querySelector('#ui[data-talk] .talk, .cuckoo .reply:not(:empty)');
      if (!box || getComputedStyle(box).visibility !== 'visible') return false;
      const b = box.getBoundingClientRect(), g = document.querySelector('.goal .now').getBoundingClientRect();
      /* The tail sticks out by design. Measure the letters alone. */
      const r = document.createRange(); r.selectNodeContents(box.querySelector('.text') || box);
      const t = r.getBoundingClientRect();
      const key = box.querySelector('.next')?.getBoundingClientRect();
      return (!key || key.top >= t.bottom) && b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && b.top >= 0 &&
        (b.top >= g.bottom || b.right <= g.left || b.left >= g.right) &&
        t.left >= b.left && t.right <= b.right && t.top >= b.top && t.bottom <= b.bottom;
    }), name);
    console.log(name, s.mode, s.phase, s.light, s.line); await p.shot(name);
  }
  const wait = (phase, n = 0, t = 0) => p.until(`bird.state.phase === '${phase}' && bird.state.clacks >= ${n} && bird.state.elapsed >= ${t}`, 30);
  /* E (or the thumb) first finishes the letters, then turns the page. A shot of every line with the
     thing it speaks of still in view. The extra second tests that the oven waits for the reader. */
  async function hear(name, words) {
    for (const [i, first] of [words].flat().entries()) {
      const line = said(first);
      if (!line) { p.ok('no talk to dismiss', !(await state()).talking); continue; }
      await p.until('game.ui.saying', 30);
      if (await p.run('game.ui.typing')) await p.act();
      const before = await state();
      await p.wait(1);
      const after = await state();
      p.ok('the whole line, at rest', after.line === line && after.talking && !after.button && before.elapsed === after.elapsed, after.line);
      if (name) await shot(name === 'bread' && i ? 'bread-2-end' : name + (i ? '-' + (i + 1) : ''));
      await p.act();
    }
  }
  async function pause(name) {
    if (p.phone) await p.click('.halt'); else await p.key('Escape');
    await new Promise(done => setTimeout(done, 350));   /* The menu slides in while the world stands still. */
    if (name) await shot(name);
    if (p.phone) await p.click('.pause .go'); else await p.key('Escape');
  }
  const call = () => p.phone ? p.click('.cuckoo .do') : p.key('KeyE');
  await p.wait(.6); await shot('square');
  if (mess) { await wait('burn', 3, .45); await shot('outside'); }
  await p.go(x, z + 5.2); if (mess) { await wait('scorched', 0, .95); await shot('burnt'); }
  await hear('start', SAY.start);
  p.ok('no call yet', !(await state()).button);
  await wait('bake', 0, 1); await shot('eyes');
  if ('sides' in p.options) {
    if (!p.phone) {
      await p.key('KeyL');
      const log = await p.run('document.querySelector(".said.on")?.textContent');
      p.ok('L kept both lines', SAY.start.every(line => log?.includes(line)));
      await shot('history'); await p.key('KeyL');
    }
    async function beside(name, a, b, near = .35, jump = false) {
      await p.go(x + a, z + b, { near }); await p.wait(.18);
      if (jump) { await p.jump(); await p.wait(.12); }
      const spot = await p.run('game.spot?.id');
      p.ok(name, jump ? ['cuckoo-box', 'cuckoo-dial'].includes(spot) : !spot, spot);
      await shot(name);
    }
    await beside('board', -3.64, -3.7); await beside('oven', -.94, -3.7);
    await wait('bake', 2); await call(); await p.go(x, z + 5.2); await hear(null, SAY.eyes[2]); await hear('clock', SAY.enter); await wait('door', 0, 1); await shot('enter');
    await beside('sill-door', -1.26, -3.75); await beside('board-door', -3.64, -3.7);
    await beside('west-jump', 3.03, -4.46, .22, true); await p.wait(.9);
    await beside('south-jump', 5.23, -2.63, .22, true);
    if (p.phone) await p.click('.prompt'); else await p.act();
    await wait('bake', 0, 1); p.ok('in the dark', (await state()).dark); return;
  }
  if (mess) {
    await p.go(x, z + 8); await p.go(x, z + 5.1); await hear(null, SAY.start); await wait('bake', 0, .7);
    await call(); await hear('dough', SAY.eyes[0]);
    p.ok('between trays', !(await state()).button); await wait('bake', 1); await p.wait(.6); await call(); await hear('early', SAY.eyes[1]);
    await wait('bake', 1); await p.wait(.7); await shot('shows'); p.ok('watch', !(await state()).button); await wait('result', 2, .5); await shot('example'); await hear('next', SAY.next);
    await hear('coal', SAY.eyes[3]); await hear('waits', SAY.wait); await wait('wait', 2, 1.4); await shot('offered');
  } else {
    await wait('bake', 1); await p.wait(.55); await shot('half');
    await wait('bake', 2); await p.wait(.55); await shot('gold');
  }
  await call(); await wait('run', 2, .43); await shot('runs'); await hear('sill', SAY.eyes[2]);
  await hear('clock', SAY.enter); await wait('door', 0, 1); await shot('enter');
  async function tap(point) {
    const pos = await p.run(({ x, y = 0, z }) => {
      const cam = game.view.camera, v = cam.position.clone().set(x, y, z).project(cam);
      return [(1 + v.x) * innerWidth / 2, (1 - v.y) * innerHeight / 2];
    }, point);
    await p.click(pos);
  }
  async function use(id, point) {
    /* After Cancel he is still standing on the loose end. Use the offered handle under his thumb. */
    if (p.phone) {
      if (id.endsWith('-a') && await p.run(id => game.spot?.id === id && !!document.querySelector('.prompt.on'), id)) await p.click('.prompt');
      else await tap(point);
      return;
    }
    await p.go(point.x, point.z, { near: .38 }); await p.wait(.2);
    const here = await p.run('game.spot?.id');
    p.ok('E at ' + id, here === id || here === id.replace(/-a$/, '-take'), here);
    await p.act();
  }
  const maker = async () => p.phone ? tap(await p.run(() => {
    const m = game.place.probe.maker; return { x: m.x, y: m.y + m.model.tall / 2, z: m.z };
  })) : p.use('cuckoo-maker');
  const up = () => use('cuckoo-dial', { x: x + 5.2, z: z - (p.phone ? 4.2 : 3.1), y: 1.15 });
  const point = (id, arrow) => p.run((id, a) => ({ ...bird.D.where(a ? { socket: [id, 'a'] } : { state: id }), y: .13 }), id, arrow);
  const on = async (id, arrow = false, mark = false) => use('cuckoo-' + id + (arrow ? '-a' : mark ? '-final' : ''), await point(id, arrow));
  /* A tap on the floor may first walk the pigeon there. If his hand still hasn't changed after the
     walk, tap once more and check that he really picked the end up or put it down. */
  async function end(id, take) {
    const changed = take ? '!!bird.D.held' : '!bird.D.held';
    await on(id, take);
    if (p.phone) {
      const by = await p.run('game.time + 3');
      await p.until(changed + ' || game.time > ' + by);
      if (!await p.run(changed)) await on(id, take);
    }
    await p.until(changed);
    if (take) await p.wait(.53);
  }
  const take = id => end(id, true), lay = id => end(id, false);
  const act = (key = 'KeyT') => p.phone ? p.click('.cuckoo .do') : p.key(key);
  async function mark(id) {
    const marked = "bird.D.machine.finals.includes('" + id + "')", before = await p.run(marked);
    await on(id, false, true); await p.until(marked + ' !== ' + before); await p.wait(.6);
  }
  async function offer(id, dx, what) {
    const at = await point(id);
    await p.go(at.x + dx, at.z, { near: .1 }); await p.wait(.4);
    const prompt = await p.run(() => document.querySelector('.prompt.on')?.innerText);
    p.ok('offered ' + what, prompt?.includes(what), prompt);
  }
  const useOffer = () => p.phone ? p.click('.prompt') : p.act();
  if (mess) {
    await p.go(x + 3.15, z - 4.46); await shot('west');
    await p.go(x + 5.2, z - 3); await shot('south');
  }
  await up(); await wait('hop', 0, .17); await shot('hop');
  await wait('bake', 0, 1.2); await shot('dark');
  await p.state();
  if (repeat) {
    for (let i = 1; i <= 3; i++) {
      await hear('burn-' + i, SAY.ears[3]);
      if (i === 2) await hear(null, SAY.count);
      if (i === 3) await hear(null, SAY.ajar);
    }
    await wait('bake', 0, 1.2); await p.state();   /* Begin counting after the door shuts, as on the first tray. */
  }
  if (mess) {
    await p.walk(0, -1, .52); await hear('out', SAY.box);
    await up(); await wait('bake', 0, .8); await call(); await hear('raw', SAY.ears[0]);
    await wait('bake', 1); await p.wait(.48); await call(); await hear('too-soon', SAY.ears[1]);
    await hear('count', SAY.count);
    await wait('run', 3, .35); await shot('knocks'); await hear('asleep', SAY.ears[3]);
    p.ok('two knocks', (await p.state()).sounds.knock === 2);
    await hear('ajar', SAY.ajar); await wait('bake', 1); await p.wait(.6); await shot('slit');
    await hear(null, SAY.ears[3]); await hear(null, SAY.wait); await wait('wait', 2, 12); await shot('held-gold');
  } else {
    await wait('bake', 1); await shot('clack');
    if (!loops) await pause('pause');
    await wait('bake', 2); await p.wait(.36);
  }
  async function step() { await call(); await p.wait(.2); await p.walk(0, -1, .52); }
  await step(); await hear('one', SAY.ears[2]);
  const first = (await p.state()).sounds;
  if (!mess) p.ok('two clacks, one coo and the door', first.clack === 2 && first.coo === 1 && first.flap === 1, JSON.stringify(first));
  await hear('come-back', SAY.box); await wait('door', 0, 1); await shot('climbed-out');
  p.ok('the first tray stays', (await state()).ears === 1);
  await up(); await wait('bake', 2); await p.wait(.36); await step(); await hear('two', SAY.two);
  await hear('why', SAY.why);
  await wait('wind', 0, .58); await shot('fall');
  await hear('wound', SAY.wound); await hear('watch', SAY.guard);
  await wait('prepare', 0, .25); await shot('stand');
  await wait('bake', 0, .8); await shot('guard');
  await hear('broken', SAY.stuck); await wait('cut', 1, 1); await shot('cut');
  if (loops && !repeat) {
    await maker();
    await hear('explain', SAY.arrow); await p.wait(1);
  }
  await take('p0'); await shot('held');
  await act('KeyQ'); await p.wait(.65); p.ok('cancelled', !(await state()).held);
  if (loops) {
    await take('p0'); await lay('p0'); await hear('wrong-turn', SAY.went(1, 'κανένα')); await wait('edit', 2, .5); await shot('loop');
    await act(); await wait('again'); await hear('draw-1', SAY.draw); await hear('coal-1', SAY.coal(2)); await hear('help', SAY.went(1, 'κανένα')); await p.wait(1);
    await act(); await wait('again'); await hear('draw-2', SAY.draw); await hear('coal-2', SAY.coal(2)); await hear('together', SAY.together); await p.wait(1);
  }
  await take('p0'); await lay('p1');
  if (loops) { await act(); await wait('wind'); }
  await wait('bake', 1, .42); await shot('first');
  await wait('cut', 2, .85); await shot('stuck');
  await take('p1'); await lay('p2');
  await hear(repeat ? 'silent-1' : 'quiet', SAY.silent); await wait('ring', 2, 1); await shot('silent');
  if (repeat) {
    await maker(); await hear('silent-2', SAY.silent); await hear(null, SAY.shrug); await wait('cut', 1, .6);
    await take('p2'); await lay('p1'); await hear('silent-3', SAY.silent); await wait('edit', 2, 1);
    p.ok('the red circle still asks for its ring', (await state()).goal === GO.missing);
    await act(); await wait('bake', 0, .6); await hear(null, SAY.draw); await shot('watching');
    await hear('coal-3', SAY.coal(2)); return;
  }
  if (loops) {
    await mark('p1'); await hear('elsewhere', SAY.elsewhere); await p.wait(1); await mark('p1');
    await mark('p2'); await hear(null, SAY.late); await wait('cut', 1, .6);
    const chain = { x: x + 4.23, z: z - 3.36, y: .45 };
    const pull = async () => { await use('cuckoo-chain', chain); await wait('wind', 0, .3); };
    await pull(); await shot('pull'); await wait('next', 2, .5); await shot('timely');
    await wait('cut', 1, .6); await take('p2'); await lay('p0'); await hear(null, SAY.went(1, 'κανένα')); await wait('edit', 2, 1);
    const text = () => p.run('bird.D.text()'), saved = await text();
    await take('p2'); await p.go(x, z + 8); await p.go(x, z + 4); await wait('edit', 0, 1);
    p.ok('still red and restored', (await state()).red && await text() === saved); await shot('saved');
    await take('p2'); await act('KeyQ'); await p.wait(.65); p.ok('Q restores', await text() === saved);
    await take('p2');
    await pause(); await p.wait(.65); p.ok('menu restores', await text() === saved);
    await take('p2'); await lay('p1'); await take('p0'); await lay('p0'); await p.wait(.8); await shot('islands');
    p.ok('everything stays', await p.run('bird.D.laid.length === 3 && bird.D.machine.moves.length === 3 && bird.D.machine.finals.length === 1'));
    await take('p0'); await lay('p1'); await take('p2'); await lay('p0'); await act(); await wait('again'); await hear(null, SAY.coal(2)); await hear('went', SAY.went(1, 'κανένα')); await p.wait(1);
    await act(); await wait('again'); await hear(null, SAY.coal(2)); await hear('led', SAY.together); await p.wait(1);
    await take('p2'); await lay('p1'); await p.wait(.6);
    for (const [id, k, picture] of [['p0', 0, 'before'], ['p1', 1, 'blond']]) {
      await mark(id); await act(); await hear(picture, k ? SAY.soon(k) : SAY.before); await wait('edit', 0, 1); await mark(id);
    }
    await act(); await hear(null, SAY.done); await hear(null, SAY.circles);
    await p.go(chain.x, chain.z); await wait('bake', 1); await pull(); await shot('pull1');
    await wait('bake'); await wait('run', 2); await pull(); await shot('pull2');
    await wait('bake'); await up(); await hear('full', SAY.full); return;
  }
  if (mess) {
    await hear('shrug', SAY.shrug); await wait('cut', 1, .65);
    await take('p2'); await lay('p1'); await hear(null, SAY.silent); await wait('edit', 2, 1); await shot('no-ring');
    await act(); await hear(null, SAY.draw); await hear('black', SAY.coal(2)); await wait('edit', 0, 1);
  }
  if (!mess) {
    if (last) { await offer('p2', 1.06, KEYS.mark); await shot('edge'); await useOffer(); }
    else await on('p2', false, true);
    await hear('calls', SAY.late); await wait('bake', 0, .32); await shot('zero');
    await wait('cut', 1, .88);
    if (last) {
      await offer('p2', 0, KEYS.cut); await shot('third'); await useOffer(); await p.wait(.72);
      p.ok('the cut, even on a ring', (await state()).held?.from === 'p2'); await shot('return-arrow');
    } else { await shot('third'); await take('p2'); }
    await lay('p0'); await wait('bake', 1, .52); await shot('back');
    await hear('miss', SAY.went(1, 'κανένα'));
    await wait('edit', 2, 1); await shot('red');
    p.ok('third arrow red', (await state()).red?.blame.arrow[0] === 'p2');
    if (last) {
      await offer('p0', 0, KEYS.red); await shot('lift'); await useOffer(); await p.wait(.72);
      p.ok('only the red one', (await state()).held?.from === 'p2');
      p.ok('first clack, even when discovered on the second', await p.run('document.querySelector(".cuckoo .strip span").textContent') === NAMES[1]); await shot('repair');
    } else await take('p2');
    await lay('p1'); await p.wait(.85); await shot('fixed');
  } else await mark('p2');
  await act(); await wait('wind', 0, .38); await shot('again'); await hear('draw', SAY.draw);
  await wait('bake', 1, .68); await shot('alone');
  await wait('run', 2, .46); await shot('cuckoo');
  await wait('result', 2, .26); await shot('gold1');
  await wait('bake', 0, .72); await shot('second'); await hear('gold2', SAY.done); await hear('memory', SAY.circles);
  await wait('bake', 0, 1.1); await shot('win');
  p.ok('the clock works', (await state()).won);
  if (!mess) {
    await p.go(x, z + 8); await p.go(x, z + 4); await wait('bake', 0, 1.6); await shot('return');
    await maker();
    await hear('loaves', SAY.recipe); await wait('edit', 0, 1); await shot('recipe');
    if (last) {
      await take('p2'); await lay('p3'); await p.wait(.8); await shot('four');
      await act(); await hear('pale', SAY.soon(2)); await wait('edit', 2, 4); await shot('extra');
      p.ok('that tray ended at two', (await state()).clacks === 2 && (await state()).goal === GO.extra);
      await mark('p2'); await mark('p3'); await shot('ready'); await act();
      await wait('next', 3, .65); await shot('timely'); await wait('cut', 1, .85); await shot('fourth');
      p.ok('no fourth speech', !(await state()).line);
      await take('p3'); await lay('p1'); await wait('bake', 1, .4); await shot('resume');
      await hear('painting', SAY.draw);
    } else {
      await act(); await hear('painting', SAY.draw); await hear('pale', SAY.soon(2)); await wait('edit', 2, 1); await shot('extra');
      await mark('p2'); await take('p2'); await lay('p3'); await p.wait(.8); await shot('four');
      await take('p3'); await lay('p1'); await mark('p3'); await shot('ready'); await act();
    }
    for (let k = 0; k < 3; k++) { await wait('bake', k, .65); await shot('bread-' + k); }
    await wait('run', 3, .5); await shot('bread-3'); await hear('bread', SAY.bread);
    p.ok('bread', (await state()).won && (await state()).n === 3);
  }
  if (last) {
    await p.wait(1.2); await shot('exit');
    await p.go(x, z + 6.25); await p.wait(1.2); await p.aim(x + (p.phone ? 1.15 : 0), z + 7.5, .8); await p.wait(.6); await shot('sign'); return;
  }
  await act('KeyR'); await hear(null, SAY.start); await wait('bake', 0, 1); await shot('restart');
  p.ok('fresh', !(await state()).eyes && await p.run('bird.D.laid.length === 1'));
};

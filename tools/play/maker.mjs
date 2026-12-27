/* The maker in the yard, the test floor behind his page, and the three ways back. With fingers too: --phone, --phone --size=390x844. Then the first talk begins with a finger on him, from five metres away
     tools/turn.sh node tools/play.mjs tools/play/maker.mjs /tmp/maker */
export default async p => {
  await p.begin(); await p.wait(.5); await p.shot('start');
  const has = (list, part) => p.ok(`«${part}»`, list.some(l => l.text?.includes(part)), list.map(l => l.text).join(' | ')), goal = async () => (await p.state()).goal?.text, asked = await goal();
  const place = () => p.run('game.name'), arrived = name => p.until(`game.name === '${name}' && game.mode === 'play'`, 30);
  await p.go(-6, 7.4); await p.aim(-7.4, 10.6, 1.1); await p.wait(2); await p.shot('draws'); await p.wait(5.2); await p.shot('thinks');
  /* Beside him with one's back to him, as one stops who has walked past: E is his there too. */
  await p.go(-8.7, 9.6); await p.run('game.hero.yaw = Math.atan2(game.hero.x - game.place.probe.maker.x, game.hero.z - game.place.probe.maker.z), 0'); await p.wait(.1); p.ok('beside him, turned away from him, E is his', await p.run('game.spot?.id') === 'maker'); await p.shot('beside');
  if (p.phone) {
    await p.go(-5.8, 5.6); await p.aim(-7.6, 10.29, 1); await p.wait(.3); p.ok('from here E does not reach him', await p.run('game.spot?.id ?? null') === null);
    const at = await p.run(() => { const { maker: m } = game.place.probe, { matrixWorldInverse: { elements: v }, projectionMatrix: { elements: q } } = game.view.camera, on = (e, a) => [0, 1, 2, 3].map(i => e[i] * a[0] + e[i + 4] * a[1] + e[i + 8] * a[2] + e[i + 12] * a[3]), [x, y, , w] = on(q, on(v, [m.x, m.y + .9, m.z, 1])); return [(x / w + 1) / 2 * innerWidth, (1 - y / w) / 2 * innerHeight]; });
    await p.click(at); await p.until("game.mode === 'scene'", 8); p.ok('a finger on him brings one to him', await p.run('Math.hypot(game.hero.x - game.place.probe.maker.x, game.hero.z - game.place.probe.maker.z)') < 2.1);
  } else await p.use('maker');
  p.ok('and no task stands over his words', !(await goal()), await goal()); await p.wait(1.6); await p.shot('says');
  let l = await p.read(); has(l, 'σου αρέσουν οι γρίφοι'); p.ok('he asks', l.ask?.text.startsWith('Θέλεις να τους δοκιμάσεις') && l.ask.options.join('/') === 'Ναι, πάμε!/Όχι τώρα, ίσως μετά.', JSON.stringify(l.ask)); await p.shot('asks');
  await p.choose(2); has(await p.read(), 'αν θες κάποια άλλη στιγμή'); p.ok('the goal of the yard is what it was', await goal() === asked, await goal());
  await p.wait(1.5); await p.use('maker'); l = await p.read(); p.ok('the second time only the question', l.ask?.text.startsWith('Γεια! Θες να πάμε') && l.length <= 1, JSON.stringify(l));
  await p.choose(1); await arrived('trials'); p.ok('on the floor', true); await p.wait(.6); await p.shot('floor');
  l = await p.read(); has(l, 'Βλέπεις αυτά τα πατώματα;'); p.ok('and a goal stands', /^Περπάτα ως το σκούρο πάτωμα/.test(await goal()));
  await p.go(8.2, -2.2); await p.aim(9.9, -5, .8); await p.wait(.7); await p.shot('sign');
  await p.go(7, -8); await p.wait(.5); await p.shot('in-the-frame');
  const n = await p.run('game.place.probe.all.length');   /* three frames to a row: an empty one is there only until the row is full */
  if (n % 3) { await p.go(7 + 17 * (n % 3), -8 - 17 * Math.floor(n / 3)); has(await p.read(), 'Εδώ δεν έχει μπει τίποτα'); await p.shot('faint'); }
  await p.go(7, 1); await p.go(6.4, .4); await p.until('Math.hypot(game.place.probe.maker.x - game.place.probe.home.x, game.place.probe.maker.z - game.place.probe.home.z) < .5', 15);   /* he had gone along into the frame */
  await p.use('maker'); await p.wait(1.4); await p.shot('floor-talk'); l = await p.read(); p.ok('back?', l.ask?.text === 'Θες να γυρίσουμε στην αυλή;'); await p.choose(2); has(await p.read(), 'πες μου όταν θες να φύγουμε');
  await p.wait(1.2); await p.go(6.8, 1.7); await p.go(5, -.65, { near: .25 }); await p.aim(4.5, -1.3, 1.2); await p.wait(.3); await p.shot('board'); p.ok('before the drawing E is the way back', await p.run("game.spot?.id") === 'back'); await p.act(); await arrived('yard'); await p.wait(.4); await p.shot('home'); has(await p.read(), 'Ευχαριστώ που ήρθες');
  const at = await p.run('[game.hero.x, game.hero.z]'); p.ok('beside him', Math.hypot(at[0] + 5.98, at[1] - 8.65) < .6, at.join()); p.ok('and the goal is what it was', await goal() === asked);
  await p.wait(1.2); await p.use('maker'); await p.read(); await p.choose(1); await arrived('trials'); await p.wait(.4); p.ok('whoever knows the way is told nothing', (await p.read()).length === 0);
  await p.run('game.pause(); 0'); await p.wait(.1); await p.shot('menu'); p.ok('the menu says where it leads', await p.run(`document.querySelector('.pause').textContent.includes('δίπλα στον Δημιουργό')`));
  await p.run('game.leave(); 0'); await arrived('yard'); p.ok('nor in the yard the next time', (await p.read()).length === 0); p.ok('in the yard', await place() === 'yard');
};

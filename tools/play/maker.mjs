/* The maker in the yard, the test floor behind his page, and the three ways back. With fingers too: --phone, --phone --size=390x844
     tools/turn.sh node tools/play.mjs tools/play/maker.mjs /tmp/maker */
export default async p => {
  await p.begin(); await p.wait(.5); await p.shot('start');
  const has = (list, part) => p.ok(`«${part}»`, list.some(l => l.text?.includes(part)), list.map(l => l.text).join(' | ')), goal = async () => (await p.state()).goal?.text, asked = await goal();
  const place = () => p.run('game.name'), arrived = name => p.until(`game.name === '${name}' && game.mode === 'play'`, 30);
  await p.go(-6, 7.4); await p.aim(-7.4, 10.6, 1.1); await p.wait(2); await p.shot('draws'); await p.wait(5.2); await p.shot('thinks');
  await p.use('maker'); await p.wait(1.6); await p.shot('says');
  let l = await p.read(); has(l, 'Εγώ το φτιάχνω αυτό το παιχνίδι'); p.ok('he asks', l.ask?.text.startsWith('Θες να δοκιμάσεις') && l.ask.options.join() === 'Πάμε.,Όχι τώρα.', JSON.stringify(l.ask)); await p.shot('asks');
  await p.choose(2); has(await p.read(), 'δεν τελειώνω σύντομα'); p.ok('the goal of the yard is what it was', await goal() === asked, await goal());
  await p.wait(1.5); await p.use('maker'); l = await p.read(); p.ok('the second time only the question', l.ask?.text.startsWith('Πάμε στο χαρτί') && l.length <= 1, JSON.stringify(l));
  await p.choose(1); await arrived('trials'); p.ok('on the floor', true); await p.wait(.6); await p.shot('floor');
  l = await p.read(); has(l, 'Αυτό είναι το χαρτί μου'); has(l, 'Τα αχνά είναι άδεια'); p.ok('and a goal stands', /τετράγωνο με το μαύρο/.test(await goal()));
  await p.go(8.2, -2.2); await p.aim(9.9, -5, .8); await p.wait(.7); await p.shot('sign');
  await p.go(7, -8); await p.wait(.5); await p.shot('in-the-frame');
  await p.go(17.5, -8); has(await p.read(), 'Εδώ δεν έχει μπει τίποτα'); await p.shot('faint');
  await p.go(7, 1); await p.go(6.4, .4); await p.use('maker'); await p.wait(1.4); await p.shot('floor-talk'); l = await p.read(); has(l, 'Μπαίνεις από το άνοιγμα'); p.ok('back?', l.ask?.text === 'Γυρνάμε στην αυλή;'); await p.choose(2); has(await p.read(), 'Με την ησυχία σου');
  await p.wait(1.2); await p.go(6.8, 1.7); await p.go(5, -.65, { near: .25 }); await p.aim(4.5, -1.3, 1.2); await p.wait(.3); await p.shot('board'); p.ok('before the drawing E is the way back', await p.run("game.spot?.id") === 'back'); await p.act(); await arrived('yard'); await p.wait(.4); await p.shot('home'); has(await p.read(), 'Εδώ τουλάχιστον έχει τοίχους');
  const at = await p.run('[game.hero.x, game.hero.z]'); p.ok('beside him', Math.hypot(at[0] + 5.98, at[1] - 8.65) < .6, at.join()); p.ok('and the goal is what it was', await goal() === asked);
  await p.wait(1.2); await p.use('maker'); await p.read(); await p.choose(1); await arrived('trials'); await p.wait(.4); has(await p.read(), 'Πάλι εδώ;');
  await p.run('game.pause(); 0'); await p.wait(.1); await p.shot('menu'); p.ok('the menu says where it leads', await p.run(`document.querySelector('.pause').textContent.includes('δίπλα στον Δημιουργό')`));
  await p.run('game.leave(); 0'); await arrived('yard'); has(await p.read(), 'Καλώς ήρθες πίσω'); p.ok('in the yard', await place() === 'yard');
};

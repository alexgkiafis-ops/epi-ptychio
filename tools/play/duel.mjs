/* The duel on the test floor, from the maker in the yard to the end of the fourth level and back: each level lost once and won once, with a picture of every kind of moment. With fingers too: --phone, --phone --size=390x844
     tools/turn.sh node tools/play.mjs tools/play/duel.mjs /tmp/duel */
const X = 7, Z = -12.5;   /* the middle of the first frame, lay(0) in src/trials/look.js */
const kit = p => {
  const d = () => p.run(() => { const t = game.place.probe.all[0].trial.probe, m = t.match; return { phase: m.phase, beat: t.beat, busy: t.busy, seated: t.seated, level: m.level, side: m.side, word: m.word, plain: m.plain, cut: m.cut, n: m.number, bubble: t.bubble, big: document.querySelector('.duel-key.big span')?.textContent, marks: m.show.marks }; });
  const press = p.phone ? { a: 'left', b: 'right', up: 'up', down: 'down', left: 'left', right: 'right' } : { a: 'KeyA', b: 'KeyD', up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
  const hit = async k => p.phone ? p.click(`.duel-cross .${press[k]}`) : p.key(press[k]);
  const go = async () => p.phone ? p.click('.duel-key.big') : p.key('KeyE');
  const talk = async (max = 90) => { for (let i = 0; i < max; i++) { const s = await d(); if (!s.busy && s.seated && s.big !== 'Πιο γρήγορα') break; if (s.beat === 'line') { await go(); await p.wait(.1); if ((await d()).beat === 'line') await go(); } await p.wait(.15); } await p.wait(.45); return d(); };
  const write = async w => { const s = await d(); for (let i = 0; i < s.word.length; i++) await hit('down'); for (const c of w) await hit(c === '^' ? 'up' : c); };
  const say = async i => { for (let k = 1; k !== i; k += Math.sign(i - 1)) await hit(i > 1 ? 'right' : 'left'); await go(); };
  const swap = async () => p.phone ? p.click('.duel-key.swap') : p.key('KeyC');
  const sit = async () => { await p.go(X, Z + 3.7, { near: .35 }); await p.run('game.hero.yaw = Math.PI, 0'); await p.wait(.2); await p.act(); await p.wait(.3); }, over = async () => { await p.use('maker'); for (let i = 0; i < 12; i++) { const l = await p.read(); if (l.ask) { await p.choose(1); break; } } await p.until("game.name === 'trials' && game.mode === 'play'", 30); await p.wait(.5); };
  return { d, hit, go, talk, write, say, swap, sit, over };
};

export default async p => {
  const k = kit(p); let n = 0; const shot = x => p.shot(`${String(++n).padStart(2, '0')}-${x}`), lines = []; const talk = async () => { const s = await k.talk(); return s; };
  await p.begin(); await k.over(); await p.read(); await k.sit(); await talk(); await shot('l1-mymove');
  await k.write('aabb'); await k.go(); await talk(); await shot('l1-times'); await k.say(0); await p.wait(1.3); await shot('l1-lost'); await talk(); await k.go(); await talk(); await k.say(2); await p.wait(1.5); await shot('l1-won'); await talk(); await shot('l1-first-you');
  await k.write('a^b^'); await k.go(); await talk(); await k.say(2); await talk(); await shot('l1-record'); p.ok('level 1', (await k.d()).phase === 'over'); await k.go();
  await p.wait(1.5); await shot('l2-begins'); await talk(); await k.write('abab'); await k.go(); await talk(); await shot('l2-cut'); await k.say(2); await p.wait(1.5); await shot('l2-lost'); await talk(); await shot('l2-again');
  await k.write('aaaabbbb'); await k.go(); await talk(); await k.say(0); await p.wait(1.5); await shot('l2-won'); await talk(); await k.write('aaaabbbb'); await k.go(); await talk(); await k.say(0); await talk(); await k.write('b^a^'); await k.go(); await talk(); await k.say(0); await talk(); await shot('l2-record'); p.ok('level 2', (await k.d()).phase === 'over'); await k.go();
  await talk(); await shot('l3-begins'); await k.write('aaaab'); await k.go(); await talk(); await k.say(2); await p.wait(1.5); await shot('l3-lost'); await talk(); await k.write('aaaaabbbb'); await k.go(); await talk(); await k.say(3); await p.wait(1.5); await shot('l3-more'); await talk(); await k.go(); await talk(); await k.say(0); await p.wait(1.5); await shot('l3-won'); await talk(); await k.write('aa^b^'); await shot('l3-word'); await k.go(); await talk(); await k.say(0); await talk(); await shot('l3-record'); p.ok('level 3', (await k.d()).phase === 'over'); await k.go();
  await talk(); await shot('l4-begins'); await k.write('abba'); await k.go(); await talk(); await k.say(0); await talk(); await shot('l4-lost'); await k.write('aabaa'); await k.go(); await talk(); await k.say(2); await talk(); await shot('l4-lost2');
  await k.swap(); await p.wait(2.4); await shot('l4-walk'); await talk(); await shot('l4-number'); await k.go(); await p.wait(.5); await talk(); await shot('l4-cut'); await k.go(); await p.wait(2); await shot('l4-broke'); await talk(); await k.go(); await talk(); await k.hit('right'); await k.go(); await p.wait(1.6); await shot('l4-holds'); await talk();
  for (let i = 0; i < 2; i++) { await k.go(); await talk(); await k.go(); await talk(); } await shot('l4-won'); p.ok('level 4', (await k.d()).phase === 'over');
  if (p.phone) await p.click('.duel-key.rise'); else await p.key('KeyQ'); await p.wait(.5); await p.go(8.6, -2.5); await p.aim(9.9, -5, .8); await p.wait(.6); await shot('sign-full'); await p.go(6.8, 1.7); await p.go(5, -.65, { near: .25 }); await p.aim(4.5, -1.3, 1.2); await p.wait(.3); await p.act(); await p.until("game.name === 'yard' && game.mode === 'play'", 30); await p.wait(.5); await shot('yard-again'); await p.read(); console.log(JSON.stringify((await p.state()).goal));
};

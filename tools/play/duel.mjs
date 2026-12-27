/* The duel on the test floor, from the maker in the yard to the end of the fourth level and back: each level lost once and won once, with a picture of every kind of moment. With fingers too: --phone, --phone --size=390x844
   It checks what only a picture shows: that on a phone his words lie on none of the four slabs and the strip on none of his bubbles, and that a slab of the player says what the player has said.
     tools/turn.sh node tools/play.mjs tools/play/duel.mjs /tmp/duel */
const X = 7, Z = -12.5;   /* the middle of the first frame, lay(0) in src/trials/look.js */
const kit = p => {
  const d = () => p.run(() => { const t = game.place.probe.all[0].trial.probe, m = t.match; return { phase: m.phase, beat: t.beat, busy: t.busy, seated: t.seated, level: m.level, side: m.side, word: m.word, plain: m.plain, cut: m.cut, n: m.number, bubble: t.bubble, big: document.querySelector('.duel-key.big span')?.textContent, marks: m.show.marks, turned: t.floor.now.turned, slab: t.floor.now.slabs[3], times: t.floor.now.times, had: t.floor.now.had }; });
  /** Which of the four slabs lie under his words now, as the lens shows them. */
  const under = () => p.run((X, Z) => {
    const talk = document.querySelector('.talk.on'); if (!talk) return null;
    const { matrixWorldInverse: { elements: v }, projectionMatrix: { elements: q } } = game.view.camera, on = (m, [x, y, z, w]) => [0, 1, 2, 3].map(i => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w), boxes = [talk, talk.querySelector('.who')].map(e => e.getBoundingClientRect());
    return [['n', -3.3, -2.7], ['w', -3.3, 2.7], ['y', 3.3, -2.7], ['i', 3.3, 2.7]].filter(([, x, z]) => {
      const all = [[-1.5, -.6], [1.5, -.6], [-1.5, .6], [1.5, .6]].map(([a, b]) => { const [cx, cy, , w] = on(q, on(v, [X + x + a, .05, Z + z + b, 1])); return [(cx / w + 1) / 2 * innerWidth, (1 - cy / w) / 2 * innerHeight]; }), xs = all.map(a => a[0]), ys = all.map(a => a[1]);
      return boxes.some(b => b.width && b.left < Math.max(...xs) - 2 && b.right > Math.min(...xs) + 2 && b.top < Math.max(...ys) - 2 && b.bottom > Math.min(...ys) + 2);
    }).map(([name]) => name).join();
  }, X, Z);
  const press = p.phone ? { a: 'left', b: 'right', up: 'up', down: 'down', left: 'left', right: 'right' } : { a: 'KeyA', b: 'KeyD', up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
  const hit = async k => p.phone ? p.click(`.duel-cross .${press[k]}`) : p.key(press[k]);
  const go = async () => p.phone ? p.click('.duel-key.big') : p.key('KeyE');
  const talk = async (max = 90) => { for (let i = 0; i < max; i++) { const s = await d(); if (!s.busy && s.seated && s.big !== 'Πιο γρήγορα') break; if (s.beat === 'turn') await go(); else if (s.beat === 'line') { await go(); await p.wait(.1); if ((await d()).beat === 'line') await go(); } await p.wait(.15); } await p.wait(.45); return d(); };
  const write = async w => { const s = await d(); for (let i = 0; i < s.word.length; i++) await hit('down'); for (const c of w) await hit(c === '^' ? 'up' : c); };
  const say = async i => { for (let k = 1; k !== i; k += Math.sign(i - 1)) await hit(i > 1 ? 'right' : 'left'); await go(); };
  const swap = async () => p.phone ? p.click('.duel-key.swap') : p.key('KeyC');
  const sit = async () => { await p.go(X, Z + 3.7, { near: .35 }); await p.run('game.hero.yaw = Math.PI, 0'); await p.wait(.2); await p.act(); await p.wait(.3); }, over = async () => { await p.use('maker'); for (let i = 0; i < 12; i++) { const l = await p.read(); if (l.ask) { await p.choose(1); break; } } await p.until("game.name === 'trials' && game.mode === 'play'", 30); await p.wait(.5); };
  const up = async () => p.phone ? p.click('.duel-key.rise') : p.key('KeyQ');
  /** Does the strip lie on what hangs over his head? null: nothing hangs there (on the lowest phones a long word finds no place beside a long proof). */
  const hidden = () => p.run(() => { const s = document.querySelector('.label.speech:not(.off)>span')?.getBoundingClientRect(), d = document.querySelector('.duel')?.getBoundingClientRect(); return s?.width && d?.width ? s.left < d.right - 2 && s.right > d.left + 2 && s.top < d.bottom - 2 && s.bottom > d.top + 2 : null; });
  return { d, under, hidden, hit, go, talk, write, say, swap, sit, over, up };
};

export default async p => {
  const k = kit(p); let n = 0; const shot = x => p.shot(`${String(++n).padStart(2, '0')}-${x}`), talk = async () => { const s = await k.talk(); if (p.phone && s.bubble) p.ok(`the strip does not lie on «${s.bubble}»`, !await k.hidden()); return s; };
  /** Until he speaks: then it has been judged. And until the slab with this number has turned over. what: his words there cover no slab. */
  const said = async what => { for (let i = 0; i < 200 && (await k.d()).beat !== 'line'; i++) await p.wait(.1); await p.wait(.8); if (p.phone) p.ok(`no slab lies under his words: ${what}`, await k.under() === '', `${await k.under()}`); },
    /** Until he shows what would have been with this number. The slab of the player says something else then: what he has said. */
    shows = async (i, mine) => { for (let j = 0; j < 200; j++) { const s = await k.d(); if (s.beat === 'again' && s.had && s.times === i) { p.ok(`he shows ${i}, and the slab still says ${mine}`, s.slab.startsWith(`i = ${mine}`), s.slab); await p.wait(.6); return; } await p.wait(.05); } p.ok(`he shows ${i}`, false); }, turn = async i => { for (let j = 0; j < 200; j++) { const s = await k.d(); if (s.beat === 'turn' && s.turned === i + 1) return; if (s.beat === 'line') await k.go(); await p.wait(.1); } };
  await p.begin(); await k.over(); await p.read(); await k.sit(); await said('how it goes'); await shot('l1-how'); await talk(); await shot('l1-mymove');
  await k.write('aabb'); await k.go(); await said('the cut'); await shot('l1-cut'); await talk(); await shot('l1-times'); await k.say(0); await said('lost'); await shot('l1-lost'); await talk(); await k.go(); await talk(); await k.say(2); await said('won'); await shot('l1-won'); await talk(); await shot('l1-first-you');
  await k.write('aabb'); await k.go(); await talk(); await shot('l1-power'); await k.write('a^b^'); await k.go(); await talk(); await k.say(2); await talk(); await shot('l1-over'); p.ok('level 1', (await k.d()).phase === 'over'); await k.go();
  await said('what regular means'); await shot('l2-begins'); await talk(); await k.write('abab'); await k.go(); await talk(); await shot('l2-cut'); await k.say(2); await shows(0, 2); await shot('l2-shows0'); await shows(3, 2); await shot('l2-shows3'); await said('why it was lost'); { const s = await k.d(); p.ok('and it ends on what he said', s.times === 2 && !s.had, JSON.stringify(s)); } await shot('l2-lost'); await talk(); await shot('l2-again');
  await k.write('aaaabbbb'); await k.go(); await talk(); await k.say(0); await said('the second level, a round'); await shot('l2-won'); await talk(); await k.write('aaaabbbb'); await k.go(); await talk(); await k.say(0); await talk(); await k.write('b^a^'); await k.go(); await talk(); await k.say(0);
  for (let i = 0; i < 4; i++) { await turn(i); await p.wait(.6); await shot(`l2-proof${i + 1}`); await k.go(); } await talk(); p.ok('level 2', (await k.d()).phase === 'over'); await k.go();
  await talk(); await shot('l3-begins'); await k.write('aa^a^b^'); await k.go(); await talk(); await k.say(2); await said('more did not help'); await shot('l3-lost'); await talk(); await k.write('aa^b^'); await shot('l3-word'); await k.go(); await talk(); await k.say(0); await said('the third level'); await shot('l3-won'); await talk(); await shot('l3-record'); p.ok('level 3', (await k.d()).phase === 'over'); await k.go();
  await talk(); await shot('l4-begins'); await k.write('abba'); await k.go(); await talk(); await k.say(0); await talk(); await shot('l4-lost'); await k.write('aabaa'); await k.go(); await talk(); await k.say(2); await talk(); await shot('l4-lost2');
  await k.swap(); await p.wait(2.4); await shot('l4-walk'); await talk(); await shot('l4-number'); await k.go(); await p.wait(.5); await talk(); await shot('l4-cut'); await k.hit('up'); await k.go(); await said('the cut broke'); await shot('l4-broke'); await talk(); await k.go(); await talk(); await k.hit('right'); await shot('l4-cut2'); await k.go(); await said('it held'); await shot('l4-holds'); await k.go(); await p.wait(.9); await shot('l4-seams'); await talk(); await shot('l4-won'); p.ok('level 4', (await k.d()).phase === 'over');
  /* Up, down again on his own square, and once more from the beginning. */
  await k.up(); await p.wait(1.5); await shot('up'); p.ok('the row is empty', await p.run("game.place.probe.all[0].trial.probe.floor.now.cells.length === 0")); await p.go(X + 5.8, Z - 1.8); await p.go(X + 5.8, Z + 3); await k.sit(); await p.wait(3); await shot('down-again'); await k.go(); await talk(); await shot('from-the-beginning'); p.ok('level 1 again', (await k.d()).level === 1 && (await k.d()).phase === 'word');
  await k.up(); await p.wait(.5); await p.go(8.6, -2.5); await p.aim(9.9, -5, .8); await p.wait(.6); await shot('sign-full'); await p.go(6.8, 1.7); await p.go(5, -.65, { near: .25 }); await p.aim(4.5, -1.3, 1.2); await p.wait(.3); await p.act(); await p.until("game.name === 'yard' && game.mode === 'play'", 30); await p.wait(.5); await shot('yard-again'); await p.read(); console.log(JSON.stringify((await p.state()).goal));
};

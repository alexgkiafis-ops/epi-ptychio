/* Plays the cable car (src/courses/k25/mountain/cable.js) for tools/play/mountain.mjs, whose head says what the kit is.
     tools/turn.sh node tools/play.mjs tools/play/mountain.mjs <folder> --from=rope --to=leave [--way=mistakes|strays] [--phone] [--size=390x844]
   intended   up the stairs, Μήτσος, bbaa, bbbaaa, the board, both lamps, the paper of Ελευθερία
   mistakes   cabins first, a weight after a cabin, nine things, seven wrong expressions, balanced twice without a cabin at the ladder, wrong pieces in the paper
   strays     nobody listens: to the shelves before he has said hello, off again in the middle of a sentence, half an expression, the crank, the cabin that is shut, and without the paper into the cabin */
export default kit => {
  const { p, ok, wrong, L, get, mem, goal, until, quiet, settle, heard, hears, showing, wants, shot, seen, go, use, says, shuts, fill, again } = kit, P = 'game.place.probe', R = `${P}.S.rope.probe`, B = `${P}.S.rule.probe`, T = L.ROPE, ANY = '(a ∪ b)';
  const point = name => get(`(q => ({ x: q.x, z: q.z }))(${P}.P.${name})`), row = () => get(`${P}.room.rope.row`), still = () => until(`${R}.still`, 20), SPOT = { b: 'shelf-b', a: 'shelf-a', '-': 'unhook' }, HANDLE = { b: 'shelfB', a: 'shelfA', '-': 'unhook' };
  /** He goes to each handle and presses E. '-': the lever that lets the last one go. */
  async function hangs(what) {
    p.still = true; let was = null;
    for (const c of what) { if (await get(`${P}.talking`)) await quiet(); if (c !== was) { const q = await point(HANDLE[c]); await go({ x: q.x, z: q.z + .75 }, .25); await p.use(SPOT[c]); } else await p.act(); was = c; await p.wait(.45); }
    p.still = false; await still();
  }
  /** Both machines and both lamps say what hangs there. */
  async function agree(what, balance, ladder) {
    const s = await get(`(() => { const r = ${R}, f = r.C.fed; return { row: ${P}.room.rope.row, read: r.read, stack: f.word, yes: f.yes, lanterns: r.D.lights.join(' ') }; })()`); ok(`«${what || 'ε'}» hangs there, and both machines have read it`, s.row === what && s.read === what && s.stack === what && s.yes === balance, JSON.stringify(s));
    if (ladder !== undefined) ok(`the machine of the ladder says ${ladder ? 'yes' : 'no'}`, s.lanterns.includes('q3') === ladder, s.lanterns);
  }
  const sees = async (name, pic) => { await hears(T.sees[name]); await p.wait(.9); if (pic) await shot(pic); await quiet(); heard(T.sees[name]); };

  /* ---------- Until one lamp is still dark ---------- */
  async function climbs() {
    if (await get('game.hero.y > 22')) return;
    await wants(L.GOALS.rope.up.text, true); await shot('foot-of-the-stairs');
    for (const name of ['stairsFoot', 'stairsTop']) await go(await point(name), 1); await p.wait(1.4); await shot('terrace'); await quiet(); for (const l of [T.down].flat()) heard(l);
    for (const name of ['stairs2Foot', 'stairs2Top']) await go(await point(name), 1);
  }
  async function rope() {
    await climbs();
    if (!(await mem()).mitsos) {
      await p.wait(1.6); await wants(L.GOALS.rope.talk.text, true); await shot('deck'); const m = await get(`(w => ({ x: w.x, z: w.z }))(${P}.WHO.mitsos)`); await go({ x: m.x - .8, z: m.z + 2 }, .8);
      await hears(T.hello[0]); await p.wait(.6); await seen(); await shot('hello'); await showing(T.hello[2], 'shelves'); await showing(T.hello[3], 'machine'); await quiet(); for (const l of T.hello) heard(l); ok('he knows what hangs there', (await mem()).mitsos === 1);
    }
    await wants(L.GOALS.rope.hang.text, true); await go(await point('stand'), .5); await p.wait(.8); await shot('stand');
    if (wrong) {
      await hangs('a'); await agree('a', false); await sees('cabins', 'cabin-alone'); await hangs('b'); await agree('ab', false); await sees('order', 'order'); await hangs('--'); await sees('nothing');
      await hangs('bbbbbbbb'); await hangs('b'); await p.wait(.8); await shot('full'); await quiet(); heard(T.full); await agree('b'.repeat(8), false); await hangs('------'); await quiet(); await hangs('aa');
    } else { await hangs('b'); await agree('b', false); await shot('first'); await sees('weights'); await says('mitsos', T.sees.weights); await hangs('baa'); }
    await agree('bbaa', true); await sees('weightAtLadder', 'weight-at-ladder'); await wants(L.GOALS.rope.ladder.text, true); await says('granny', L.IDLE.hang);
    if (wrong) { await hangs('a'); await sees('onlyLadder'); await hangs('-'); await hears(T.help[0]); await p.wait(.6); await shot('help'); await quiet(); heard(T.help[0]); }
    await hangs('--baa'); await hangs('a'); await agree('bbbaaa', true); await hears(T.sees.ready); await p.wait(.9); await shot('ready'); await showing(T.why[0], 'why'); for (let i = 0; i < 6 && !p.heard.at(-1)?.text?.includes(T.why[1]); i++) { await p.act(); await p.wait(.3); }
    await p.wait(1.1); await shot('dust'); await p.wait(2.2); await shot('board'); await settle(); for (const l of [T.sees.ready, ...T.why]) heard(l); ok('he knows which lamp is missing', (await mem()).mitsos === 2);
  }

  /* ---------- The board ---------- */
  const KEY = { a: 'KeyA', b: 'KeyB', [ANY]: 'KeyU', '*': 'Digit8' }, SIGN = ['a', 'b', ANY, '*'], signs = t => t.match(/\(a ∪ b\)|[ab*]/g) ?? [], press = (key, css) => p.phone ? p.click(css) : p.key(key);
  const writes = async t => { for (const s of signs(t)) { await press(KEY[s], `.ladder .signs .press:nth-child(${SIGN.indexOf(s) + 1})`); await p.wait(.12); } ok(`the board says ${t}`, (await get(`${B}.text`)).endsWith(t), await get(`${B}.text`)); };
  const wipes = async () => { for (let i = 0; i < 12 && await get(`${B}.text`); i++) { await press('KeyX', '.ladder .acts .press:nth-child(1)'); await p.wait(.12); } }, sends = () => press('KeyE', '.ladder .acts .press:nth-child(2)'), sits = async () => { await go(await point('rule'), .5); await quiet(); if (!await get(`${B}.writing`)) await use('ladder-board'); await p.wait(1); ok('he writes', await get(`${B}.writing`)); };
  const WRONG = [['last', `${ANY}*a`], ['second', `${ANY}*a${ANY}`], ['anywhere', `${ANY}*a${ANY}*`], ['fromStart', `${ANY}${ANY}a${ANY}*`], ['three', `a${ANY}${ANY}`], ['otherShort', `${ANY}*`], ['otherMissing', `${ANY}*aa${ANY}`]];
  async function errs([name, text], n) {
    await wipes(); await writes(text); await sends(); if (n === 1) { await p.wait(.5); await shot('coughs'); }
    const lines = [L.RULE.wrong[name]].flat(); await hears(lines[0]); await p.wait(1.8); await shot(`wrong-${name}`); const word = await get(`${B}.fault`); ok(`«${word || 'ε'}» hangs on the rope`, (await row()) === word, await row()); await settle(); for (const l of lines) heard(l);
    if (n > 1) heard(L.RULE.help[n === 2 ? 'second' : 'third']); ok('and what he had hung is back', (await row()) === 'bbbaaa', await row());
  }
  async function rule() {
    await wants(L.GOALS.rule.go.text, true); await says('mitsos', T.wait); await go(await point('rule'), .5); await hears(L.RULE.hello[0]); await p.wait(.6); await seen(); await shot('at-the-board'); await showing(L.RULE.hello[1], 'places'); await quiet(); for (const l of L.RULE.hello) heard(l);
    await wants(L.GOALS.rule.write.text); await sits(); await shot('desk');
    if (wrong) { await sends(); await p.wait(.6); await quiet(); heard(L.RULE.wrong.blank); let n = 0; for (const w of WRONG) await errs(w, ++n); await shot('together'); await wipes(); }
    await writes(`${ANY}*a${ANY}${ANY}`); await shot('written'); await sends(); await p.wait(1.6); await shot('dust-flies'); ok('it is written down at once', (await mem()).lamp && (await mem()).row.text === ''); await hears(L.RULE.done[0][1]); await p.wait(2); await shot('takes-down'); await showing(L.RULE.done[1][1], 'two-machines'); await settle(); for (const [, l] of L.RULE.done) heard(l);
    await agree('', true, false);
  }

  /* ---------- Both lamps ---------- */
  async function both() {
    if (!(await mem()).both) {
      await wants(L.GOALS.both.hang.text, true); await go(await point('stand'), .5); if (wrong) await says('mitsos', T.again); await hangs('bb'); await hangs('a'); await hears(L.BOTH.two[0]); await p.wait(1); await shot('two-lanterns'); await quiet(); for (const l of L.BOTH.two) heard(l);
      if (wrong) { await hangs('a'); await agree('bbaa', true, false); await sees('weightAtLadder'); await hangs('a'); await agree('bbaaa', false, true); await sees('onlyLadder', 'only-ladder'); await hangs('-'); await hears(L.BOTH.help); await quiet(); heard(L.BOTH.help); }
      await hangs(wrong ? '--baaa' : '-baaa'); await agree('bbbaaa', true, true); await hears(T.sees.both); await p.wait(1.2); await shot('both-lamps'); await showing(L.BOTH.done[0], 'one-stack'); await showing(L.BOTH.done[2], 'both-languages'); await settle(); for (const l of [T.sees.both, ...L.BOTH.done]) heard(l);
      ok('the door of the cabin is open', await get(`${P}.room.rope.open`) && (await mem()).both); await shot('door');
    }
    await wants(L.GOALS.both.paper.text, true); await use('eleftheria'); await p.wait(1.2); await seen(); await shot('eleftheria'); await quiet(); for (const l of L.BOTH.paper) heard(l);
    const { JUN26_2B } = await import('../../../src/courses/k25/mountain/papers.js'); await fill('eleftheria', JUN26_2B, `!!${P}.mem.sheets?.eleftheria`); await settle(); heard(L.BOTH.written);
  }

  /* ---------- Nobody listens ---------- */
  const strays = {
    async rope() {
      if (await get('game.hero.y < 22')) for (const name of ['stairsFoot', 'stairsTop', 'stairs2Foot', 'stairs2Top']) await go(await point(name), 1.2);
      await go(await point('stand'), .5); await use('shelf-b'); await p.wait(.9); await shot('called'); await quiet(); for (const l of T.hello) heard(l); ok('and nothing hangs there yet', (await row()) === '');
      await hangs('bab'); await go({ x: -66, z: 8.6 }, .8); await p.wait(3); await quiet(); heard(T.sees.order); await shot('walks-over-it'); await again(); ok('bab still hangs there', (await row()) === 'bab', await row()); await agree('bab', false); await shot('again');
      await use('cabin'); await p.wait(.5); await quiet(); heard(L.BARRIERS['cabin.weight']); await use('crank'); await p.wait(.5); await quiet(); heard([L.BARRIERS.crank].flat()[0]);
      await go(await point('stairs2Top'), 1); await p.wait(2.4); console.log(`  on his way down: ${await goal()}`); await hangs('--bbaa'); await hangs('a'); await hears(T.sees.ready); await again(); await p.wait(1.4); await settle(); heard(T.why[1]); ok('he has heard it all the same', (await mem()).mitsos === 2);
    },
    async rule() {
      await go(await point('rule'), .5); await quiet(); await sits(); await writes(`${ANY}*a`); await sends(); await p.wait(1.4); await again(); ok('what he wrote stands there, and what he hung hangs there', (await get(`${B}.text`)) === `${ANY}*a` && (await row()) === 'bbbaaa', `${await get(`${B}.text`)} ${await row()}`);
      await sits(); if (!p.phone) { await p.key('KeyW'); await p.wait(.4); ok('a step, and he has let go of it', !await get(`${B}.writing`)); await sits(); } await writes(`${ANY}${ANY}`); await sends(); await p.wait(1.2); await again(); ok('it is right, and the rope is empty', (await mem()).lamp && (await row()) === '');
    },
    async both() {
      await go(await point('stand'), .5); await hangs('bbbaa'); await quiet(); await hangs(`${(await row()).length < 5 ? 'a' : ''}a`); await until('game.mem.both', 20); await settle(); await shot('without-the-paper'); await use('cabin'); await p.wait(2.4); ok('he sits in the cabin, and the paper has stayed with her', await get(`${P}.bench.on && !!game.mem.over?.eleftheria`)); await shot('sits-without'); await get(`${P}.S.leave && ${P}.bench.on`); await p.walk(0, 1, .4); await p.wait(1.4);
      await use('eleftheria'); await p.wait(.6); await quiet(); heard(L.BOTH.paper[0]); await get(`document.querySelector('.exam-sheet')`); if (p.phone) await p.click('.exam-sheet [data-do=later]'); else await p.key('KeyQ'); await p.wait(1); await quiet(); heard(L.LATER);
    }
  };
  return { rope, rule, both, strays };
};

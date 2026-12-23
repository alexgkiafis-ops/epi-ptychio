/* Plays the opening (docs/places/opening.md, 4) from the title to the desk, and what is written on it. Three ways:
     tools/turn.sh node tools/play.mjs tools/play/opening.mjs /tmp/opening [--way=intended|mistakes|fast] [--leave] [--phone] [--size=390x844] [--limit=600]
   intended   as the design has it                  mistakes   what somebody does who has never seen an automaton (6)
   fast       whoever knows: no thought, no latch, no line read to its end (9). It also says how long each part took
   --leave    goes away and comes back in the middle, seven times, and looks where it is then (11)
   What has to happen is checked in game.shared and in the memory of the places. The pictures are for the eye. */
export default async p => {
  const { ok, phone } = p, way = p.options.way ?? 'intended', fast = way === 'fast', wrong = way === 'mistakes', away = 'leave' in p.options, from = Date.now();
  const get = code => p.run(code), D = id => get(`JSON.parse(JSON.stringify(game.shared.${id} ?? {}))`), probe = 'game.place.probe';
  const read = async () => { if (fast) return []; const l = await p.read(); for (const { text } of l) if (/Λάθος/.test(text)) ok('nobody says «Λάθος»', false, text); return l.map(o => o.text); };
  const has = (lines, part) => ok(`«${part}»`, fast || lines.some(t => t.includes(part)), lines.join(' | ').slice(0, 160));
  const marks = [];
  const mark = async name => { marks.push([name, await get('game.time')]); };
  /* The word on the slate, letter by letter, and the bell. A thumb presses the button, a hand the key. */
  const press = c => phone ? p.click(`.door-ui .row ${c === '!' ? '.bell' : `.knock[aria-label$="${c}"]`}`) : p.key(c === '!' ? 'Space' : `Key${c.toUpperCase()}`);
  const knock = async (letters, gap = .3) => { for (const c of letters) { await press(c); await p.wait(gap); } };
  const latch = open => phone ? p.click(`.door-ui .row .${open ? 'yes' : 'no'}`) : p.key(open ? 'KeyD' : 'KeyA');
  /* E ends a line that is still being written before it means anything else. */
  const use = async (id, code) => { await p.use(id); for (let i = 0; i < 4; i++) { await p.wait(.7); if (await get(code)) return; await p.act(); } };
  /* In the head: a look at the disc, the jump, and then its reel, its hook or its whole floor. */
  const fly = async id => {
    for (let i = 0; i < 6 && !await get(`${probe}.at?.() === '${id}' || (${probe}.me.disc?.id ?? null) === '${id}' && !${probe}.me.air`); i++) {
      const d = await get(`(() => { const d = ${probe}.plan.discs.find(d => d.id === '${id}'), h = game.hero, l = Math.hypot(d.x - h.x, d.z - h.z); return [(d.x - h.x) / l, -(d.z - h.z) / l]; })()`);
      await p.walk(d[0], d[1], .2); await p.jump(); await p.wait(.9);
    }
  };
  const tie = async (a, l, b) => { await fly(a); await p.use(`reel-${a}-${l}`); await p.wait(.6); if (!await get(`!!${probe}.held`)) { await p.use(`reel-${a}-${l}`); await p.wait(.6); } if (a !== b) await fly(b); await p.use(`tie-${b}`); await p.wait(.7); };
  const hang = async id => { await fly(id); await p.use(`hook-${id}`); await p.wait(.4); };
  /** As the thought: where the word that knocks wants to go, until the tour is over. The camera looks north. */
  const follow = async () => {
    await get(`import('/src/courses/k25/head/play.js').then(m => { window.H = m; })`);
    for (let i = 0, shot = 0; i < 900 && !await get('!!game.shared.voula.been'); i++) {
      const d = await get(`(() => { const P = ${probe}, t = P.task, h = game.hero; if (!t || t.done || P.me.air) return null; if (P.me.on) { const q = H.point(P.me.on.path, P.me.on.s); return [q.dx, -q.dz, !!t.gap]; }
        const d = P.plan.disc(t.right.from), q = H.rim(d, t.right.out, H.FEET + .3), x = q.x - h.x, z = q.z - h.z, l = Math.hypot(x, z); return [x / l, -z / l, !!t.gap]; })()`);
      if (!d) { await p.wait(.2); continue; }
      if (!shot++ || d[2] && shot < 1000) { await p.shot(d[2] ? '16-gap' : '16-first'); if (d[2]) shot = 1000; }
      await p.walk(d[0], d[1], d[2] ? .45 : .16);
    }
    ok('the tour ends', await get('!!game.shared.voula.been'));
  };
  const out = async () => {
    await p.until(`${probe}.over`, 60); await p.wait(fast ? .3 : 3); await read(); await p.shot(`head-done-${marks.length}`);
    await fly(await get(`${probe}.plan.start.id`));
    const t = await get(`[${probe}.plan.tube.x, ${probe}.plan.tube.z]`);
    await p.go(...t, { near: .5 }).catch(() => {}); await p.jump(); await p.until('game.name === "k25/lodge" && game.mode === "play"', 20); await p.wait(.6);
  };

  /** Leaves, comes back, and goes through the door of the course again. */
  const door = async () => {
    await p.go(5, -10.6, { near: .5 }).catch(() => {}); if (await get('game.name') === 'yard') { await p.look(180, 10); await p.walk(0, 1, 1.4); }
    await p.until('/^k25/.test(game.name) && game.mode === "play"', 20); await p.wait(.8);
  };
  const leave = async (name, where, check = 'true') => {
    if (!away) return false;
    await p.wait(.5); await p.reload(); await p.begin(); ok(`${name}: back in the yard with the bag`, await get('game.name === "yard" && !!game.mem.bag'));
    await door(); await p.shot(`back-${name}`);
    const at = await get('[game.name, +game.hero.x.toFixed(1), +game.hero.z.toFixed(1)]');
    ok(`${name}: ${where}`, at[0] === where && !!await get(check), `${at.join(' ')} ${check}`); console.log((await p.read()).map(l => l.text).join(' | '));
    return true;
  };
  const V = `${probe}.voula`, N = `${probe}.neos`;

  /* ---------- 4.1 The yard ---------- */
  await p.begin(); await mark('yard');
  if (away) { await p.wait(1); await p.reload(); await p.begin(); ok('the bag hangs there again', !await get('game.mem.bag')); }
  await p.shot('01-yard'); await p.go(-.8, -1.6, { near: .8 });
  await p.until('game.mem.bag', 15); await p.wait(.5); await p.shot('02-bag'); has(await read(), 'φάκελοι');
  await door(); await mark('classroom'); await leave('asleep', 'k25', '!game.shared.thodoros?.open');

  /* ---------- 4.2 Thodoros ---------- */
  await p.wait(1); await p.shot('03-class'); await read();
  await use('thodoros', `!!document.querySelector('.door-ui')`); await p.wait(.6); await p.shot('04-thodoros');
  if (wrong) { await knock('ab'); await p.wait(.2); await knock('b'); await press('!'); await p.wait(.6); await p.shot('05-no'); await p.wait(1.2); await press('!'); await p.wait(1.8); await press('!'); await p.wait(1.6); ok('he stays shut', !(await D('thodoros')).open); }
  if (!fast) await knock('aba'); else await knock('aaa', .12);
  await p.shot('06-awake'); await press('!'); await p.wait(.9); await p.shot('07-open');
  ok('Thodoros is open', (await D('thodoros')).open);
  await read(); await p.go(6.3, -.6, { near: .3 }).catch(() => {}); await p.look(90, 12).catch(() => {});
  if (await get('game.name') === 'k25') await p.walk(0, 1, .8);
  await p.until('game.name === "k25/lodge" && game.mode === "play"', 20); await mark('Voula');

  /* ---------- 4.3 Voula, outside ---------- */
  await p.wait(.4); await p.shot('08-stairs'); await p.go(10.6, -.8); await use('voula', `game.place.probe.voula.standing`); await p.wait(.6); await p.shot('09-voula');
  if (wrong) { await knock('abbaab', .5); await p.shot('10-whisper'); }
  await press('!'); await p.wait(1.9); const kind = await read(); if (!fast) has(kind, 'αρχή'); await p.shot('11-kind');
  if (wrong) {
    await knock('b!'); await p.wait(2.4); has(await read(), 'αλυσίδα');
    for (let i = 0; i < 5; i++) { await knock('bb!'); await p.wait(1.6); if (i === 3) await p.shot('12-try-bab'); }
    await p.until('game.shared.voula.invited', 14).catch(() => {}); ok('bab shows her the hole', (await D('voula')).invited);
  } else {
    if (!fast) { await knock('b!'); await p.wait(1); await p.shot('12-chain'); await p.wait(1); const l = await read(); has(l, 'αλυσίδα'); has(l, 'Ένας δικός σου'); }
    else { await knock('!'); await p.wait(1.7); }
    await knock('ba', fast ? .15 : .3); await p.wait(.4); await p.shot('13-gap'); await p.until('game.shared.voula.invited', 6);
  }
  await p.wait(.6); await p.shot('14-invited'); if (!fast) has(await read(), 'μυαλό');
  await leave('invited', 'k25/lodge', `${V}.mood === 'calm' && ${V}.spots[1].when()`);
  await use('voula-slot', `game.name !== 'k25/lodge' || game.mode === 'travel'`); await p.until('game.name === "k25/head" && game.mode === "play"', 20); await mark('inside Voula');

  /* ---------- 4.4 Inside her ---------- */
  await p.wait(fast ? 1 : 3); await p.shot('15-head');
  if (!fast) { const been = await get(`!!game.shared.voula.been`); if (!been) { await p.use('thought'); await follow(); await read(); } }
  if (await leave('inside-voula', 'k25/lodge', `${V}.spots[1].when()`)) { await use('voula-slot', `game.name !== 'k25/lodge' || game.mode === 'travel'`); await p.until('game.name === "k25/head" && game.mode === "play"', 20); await p.wait(2); await p.shot('back-voula-head'); }
  if (wrong) { await tie('sulky', 'a', 'hurt'); await p.wait(6); await p.shot('16-wrong-bridge'); await read(); await p.until(`!${probe}.over`, 1); }
  await tie('sulky', 'a', 'calm');
  await p.wait(1); await p.shot('17-tied');
  if (!fast) { await p.until(`${probe}.wanted?.key === 'sulky' || ${probe}.over`, 40); if (!await get(`${probe}.over`)) {
    await fly('sulky'); await p.use('key-sulky'); await p.wait(.3);
    if (wrong) { await fly('hurt'); await p.use('hook-hurt'); await p.wait(7); await p.shot('17-key-on-stone'); await read(); ok('the stone opens to bba, and she is not whole', !await get(`${probe}.over`)); await p.use('hook-hurt'); await p.wait(.3); await fly('sulky'); }
    await p.use('hook-sulky');
  } }
  await out(); ok('her mind is whole', await get(`${probe}.voula.whole`)); await mark('the hall');

  /* ---------- 4.5 Whole, and the hall ---------- */
  await leave('voula-whole', 'k25/lodge', `${V}.whole && !${V}.isOpen`);
  await p.shot('18-whole'); if (!await get(`!!${probe}.voula.standing`)) await use('voula', `game.place.probe.voula.standing`);
  if (!fast) { await knock('bba!'); await p.wait(1.8); await p.shot('19-bba'); await knock('ba!'); } else await press('!');
  await p.wait(1.2); await p.shot('20-through'); ok('Voula is open', (await D('voula')).open); await read();
  await p.go(17, -.6); await p.wait(.6); await p.shot('21-hall'); if (!fast) has(await read(), 'ταχυδρομείο');
  await use('parcel', `game.shared.neos?.parcel`); await p.wait(.6); await p.shot('22-parcel');
  if (!fast) {
    has(await read(), 'λυόμενο'); await p.until(`${probe}.neos.word === 'ba'`, 14); await p.wait(1); await read(); await use('latch', `game.place.probe.neos.standing`);
    for (const w of ['ba', 'baa', 'b']) {
      await p.until(`${probe}.neos.word === '${w}' && !document.querySelector('.door-ui').classList.contains('off')`, 20); await p.wait(.3); await p.shot(`23-latch-${w}`);
      await latch(wrong ? w === 'baa' : w !== 'baa'); await p.wait(1.6); await p.shot(`24-judged-${w}`);
    }
    await p.until('game.mem.latch', 12); ok('the words are where they were put', await get(wrong ? '!!(game.mem.in.baa && game.mem.out.ba && game.mem.out.b)' : '!!(game.mem.in.ba && game.mem.out.baa && game.mem.in.b)')); await p.wait(1); await read();
  }
  await use('neos-slot', `game.name !== 'k25/lodge' || game.mode === 'travel'`); await p.until('game.name === "k25/head" && game.mode === "play"', 20); await mark('inside the new one');

  /* ---------- 4.6 Inside him ---------- */
  await p.wait(fast ? 1 : 4); await p.shot('25-empty'); await read();
  if (wrong) await hang('hurt');
  if (!wrong) await hang('quiet');
  await tie('quiet', 'a', 'hurt'); await tie('quiet', 'b', 'ready'); await hang('ready');
  if (await leave('inside-neos', 'k25/lodge', `${V}.isOpen && ${N}.spots[1].when()`)) { await use('neos-slot', `game.name !== 'k25/lodge' || game.mode === 'travel'`); await p.until('game.name === "k25/head" && game.mode === "play"', 20); await p.wait(2); await p.shot('back-neos-head'); ok('his bridges are as they were', await get(`${probe}.m.moves.length === 2 && ${probe}.m.finals.length`)); }
  await tie('hurt', 'a', 'hurt'); await p.shot('26-half'); await tie('hurt', 'b', 'hurt'); await tie('ready', 'a', wrong ? 'ready' : 'quiet'); await tie('ready', 'b', 'ready');
  if (wrong) {
    await p.wait(8); await p.shot('27-wrong'); console.log(await read()); ok('it is not right yet', !await get(`${probe}.over`));
    await hang('hurt'); await hang('quiet'); await p.wait(8); await read(); await tie('ready', 'a', 'quiet');
  }
  await out(); ok('his mind is whole', await get(`${probe}.neos.whole`)); await mark('Argyris');

  /* ---------- 4.6 He opens, 4.7 Argyris ---------- */
  await p.shot('28-new'); await p.until(`!document.querySelector('.door-ui')?.classList.contains('off')`, 25); if (!fast) { await p.wait(2); await read(); await knock('a!', .7); await p.wait(1.6); await knock('b', .4); }
  await press('!'); await p.wait(1.2); await p.shot('29-open'); ok('the new one is open', (await D('neos')).open); await read();
  await p.go(22.9, -.3); await p.wait(.6); await p.shot('30-argyris'); if (!fast) has(await read(), 'Παντογνώστη');
  await use('argyris', `game.mem.argyris?.signed`); await p.wait(.8); await p.shot('31-signs'); ok('he signed', await get('!!game.mem.argyris?.signed')); await read();
  await use('desk', `!!game.hero.carrying`); await p.shot('32-lift'); ok('the desk is on its head', await get('!!game.hero.carrying'));
  if (await leave('desk-on-head', 'k25/lodge', `!game.hero.carrying && ${N}.isOpen && document.querySelector('.bag b').textContent === '11'`)) {
    await p.go(22.9, -.3); await p.wait(1); await p.shot('back-argyris'); has(await read(), 'Γύρισα'); await use('desk', `!!game.hero.carrying`); ok('and it is up again', await get('!!game.hero.carrying'));
  }
  await p.go(17, 0); await p.shot('33-hall'); await p.go(9, 0); await p.wait(.4); await p.shot('34-landing'); await p.go(4, 0); await p.shot('35-stairs'); await read();
  await p.go(.7, 0, { near: .3 }).catch(() => {}); if (await get('game.name') === 'k25/lodge') { await p.look(270, 15).catch(() => {}); await p.walk(0, 1, 1); }
  await p.until('game.name === "k25" && game.mode === "play"', 20); await mark('the desk');
  await p.wait(.6); await p.shot('36-class'); await use('desk', `game.mem.desk`); await p.wait(3); await p.shot('37-put'); ok('the first desk is back', await get('!!game.mem.desk')); await read();
  ok('one of twelve', (await get('game.progress("k25").saved')) === 1);
  await leave('before-the-sheet', 'k25', '!!game.mem.desk && !game.mem.sheet');
  await p.until(`game.place.spots.find(s => s.id === 'sheet').when()`, 20); await use('sheet', `game.mode === 'scene' || !!document.querySelector('.june, .sheet, [data-keys]')`); await p.wait(3); await p.shot('38-sheet'); await mark('the sheet');
  /* ---------- 8 The player writes it: whatever is asked, with a hand or a thumb ---------- */
  const ask = `document.querySelector('.exam-sheet')?.dataset.ask`, shots = { 2: '39-keys', 5: '40-letters', 6: '41-write', 7: '42-answer' };
  let pressed = 0;
  for (let i = 0; i < 200 && !(await get('!!game.mem.sheet')); i++) {
    const kind = await get(ask);
    if (!kind) { await p.wait(.4); if (i % 4 === 3) await p.act(); continue; }
    if (shots[pressed]) await p.shot(shots[pressed]);
    if (phone) await p.click(kind === 'node' ? `.exam-sheet .node[data-id="${wrong ? 'hurt' : pressed === 2 ? 'ready' : 'quiet'}"]` : '.exam-sheet .do button');
    else { if (wrong && kind === 'node') await p.key('KeyD'); await p.key(kind === 'letter' ? 'KeyA' : 'KeyE'); }
    pressed++; await p.wait(.5);
  }
  ok('the sheet is written, in eight presses at most', await get('!!game.mem.sheet') && pressed <= 8, `${pressed}`);
  await p.wait(1.2); await p.shot('43-board'); for (let i = 0; i < 100 && !(await get('game.mode === "play" && !document.querySelector("[data-exam]")')); i++) { if (await get('game.ui.waiting')) await p.act(); await p.wait(.4); }   /* its lines wait for whoever reads them */
  await read(); await p.wait(1.5); await p.shot('44-class'); await mark('free again');
  ok('«ΠΥΛΕΣ» are open', await get('!!game.shared.gates'));
  console.log(marks.map(([n, t], i) => `${n} ${i + 1 < marks.length ? Math.round(marks[i + 1][1] - t) + ' s' : ''}`).join(' · ')); console.log(JSON.stringify(await get('game.shared')).slice(0, 700), `${Math.round((Date.now() - from) / 1000)} s of ours`);
};

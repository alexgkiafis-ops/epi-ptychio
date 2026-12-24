/* Plays the tower (docs/places/tower.md, 6) from the gate to the boat. Three ways:
     tools/turn.sh node tools/play.mjs tools/play/tower.mjs /tmp/tower [--way=intended|mistakes|fast] [--phone] [--size=390x844] [--limit=600] [--from=punch|top|landing|mirror|end] [--walk]
   intended   as the design has it: every step, every line read
   mistakes   the keys in another order, the lever too early, up without a ribbon, both wrong plates of D, both of the fisher, four wrong machines for the mirrors,
              one that is right but not the usual, a sheet put away in the middle, a reload at every station
   fast       from the gate straight to the mirrors, right at the first pull, then D, the lamp, and the sun
   --walk     goes up and down the stairs on foot. Otherwise it is set down at each station, which is what the other runs are for
   What has to happen is checked in game.mem. The pictures are for the eye. */
export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', fast = way === 'fast', from = p.options.from ?? 'gate', walk = 'walk' in p.options, Q = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  const said = [], read = async () => { const l = (await p.read()).map(o => o.text); said.push(...l); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-5).join(' | '));
  const wants = async part => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g?.includes(part) ? g : `${g} · ${await get(`JSON.stringify([${Q}.area, game.hero.x, game.hero.y, game.hero.z, ${Q}.talking, ${Q}.later])`)}`); };
  const until = (code, secs = 20) => p.until(code, secs);
  /** Everything that is being said, and what waits for a step: he shifts from one foot to the other. */
  const quiet = async () => {
    for (let i = 0; i < 14; i++) {
      await read(); await p.wait(.25);
      if (await get(`${Q}.talking || ${Q}.busy || game.mode !== 'play'`)) continue;
      if (!await get(`${Q}.later`)) return;
      await p.walk(i % 2 ? .6 : -.6, 0, .45);
    }
  };
  const point = id => get(`(() => { const p = ${`${Q}.P.${id}`}; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw ?? p.face ?? 0 }; })()`);
  /** To a station. The stairs are walked only when asked, by the points the land gives for them. */
  const to = async (id, d = 1.3) => {
    const q = await point(id), h = await get('({ x: game.hero.x, y: game.hero.y, z: game.hero.z })'), on = [q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d];
    if (Math.abs(h.y - q.y) < .9) return p.go(...on, { near: .8 });
    if (walk) { const way = await get(`${Q}.room.way?.(${h.y}, ${q.y}) ?? []`); for (const w of way) await p.go(w.x, w.z, { near: .9 }); return p.go(...on, { near: .8 }); }
    await get(`game.hero.place(${on[0]}, ${on[1]}, ${q.yaw + Math.PI}, ${q.y})`); await p.wait(.6);
  };
  /** To one who stands behind the counter: up to it, a look at him, E. (p.use plans without heights, and would go to the floor above.) */
  const speak = async who => { const q = await point(who === 'fisher' ? 'fisher' : 'mirror'); await p.go(7.9, q.z - .1, { near: .7 }); await get(`game.hero.face(${q.x}, ${q.z})`); await p.wait(.5); ok(`${who} is at hand`, await get(`game.spot?.id === '${who}'`), await get('game.spot?.id ?? null')); await p.act(); await p.wait(.3); };
  const again = async () => { await p.reload(); await p.begin(); await p.travel('k25/tower'); await p.wait(1.2); await quiet(); };
  const lay = async (bench, plate, slot) => { await p.use(`${bench}-take-${plate}`); await p.wait(.3); ok(`holds ${plate}`, await get(`${Q}.${bench === 'd' ? 'bench' : 'two'}.held === '${plate}'`)); await p.use(`${bench}-${slot}`); await p.wait(.4); ok(`${slot} = ${plate}`, await get(`${Q}.${bench === 'd' ? 'bench' : 'two'}.read()['${slot}'] === '${plate}'`)); };
  const lift = async (bench, slot) => { await p.use(`${bench}-${slot}`); await p.wait(.3); await p.key('KeyQ'); await p.wait(.3); ok(`${slot} is empty`, await get(`!${Q}.${bench === 'd' ? 'bench' : 'two'}.read()['${slot}']`)); };
  /** Writes a sheet by its own data: the right pieces, and one wrong one first if asked. stop: puts it away after two pieces. */
  const write = async (which, { off = false, stop = false } = {}) => {
    const right = await get(`(async () => { const [{ ${which} }, { maths }] = await Promise.all([import('/src/courses/k25/sheets/${which === 'SEP21_3' ? 'reduction' : 'symmetric'}.js'), import('/src/ui/maths.js')]);
      const plain = t => { const e = document.createElement('i'); e.innerHTML = maths(t); return e.textContent.replace(/\\s+/g, ' ').trim(); };
      return ${which}.parts.flatMap(p => p.ask === 'gap' ? Object.values(p.gaps).map(g => ({ yes: g.choices.filter(c => c.ok).map(c => plain(c.text)), no: plain(g.choices.find(c => !c.ok).text) })) : [{ yes: p.steps.map(s => plain(s.text)), no: null }]); })()`);
    const yes = right.flatMap(o => o.yes), no = right.map(o => o.no).filter(Boolean); let laid = 0, shots = 0, last = null;
    for (let i = 0; i < 160 && await get(`!!${Q}.paper`); i++) {
      const s = await get(`(() => { const e = document.querySelector('.exam-sheet'); return e && { ask: e.dataset.ask ?? null, bad: e.querySelectorAll('.hole.bad').length, holes: [...e.querySelectorAll('.hole')].filter(h => !h.classList.contains('full')).length, pieces: [...e.querySelectorAll('[data-do^=piece]:not([disabled])')].map(b => ({ id: b.dataset.do, text: (b.querySelector('b, span') ?? b).textContent.trim(), all: b.textContent.trim() })), read: !!e.querySelector('[data-do=read]:not([disabled])') }; })()`);
      if (s?.ask !== last && s?.ask) { last = s.ask; if (shots++ < 6) await p.shot(`${which}-${shots}-${last}`); }
      if (!s?.ask) { await p.wait(.5); continue; }
      if (s.ask === 'next') { if (p.phone && await get(`!!document.querySelector('.exam-sheet [data-do=next]')`)) await p.click('.exam-sheet [data-do=next]'); else await p.act(); await p.wait(.5); continue; }
      const has = list => s.pieces.find(o => list.includes(o.text.replace(/\s+/g, ' ')));
      const one = off && !laid ? has(no) : (() => { for (const t of yes) { const o = has([t]); if (o) return o; } })();
      if (!s.pieces.length && !s.read && !s.bad) { await p.wait(.4); continue; }
      if (!s.bad) { if (one) { await p.click(`.exam-sheet [data-do="${one.id}"]`); laid++; await p.wait(.35); if (stop && laid === 2) { await p.key('KeyQ'); await p.wait(1.5); return; } continue; } }
      if (s.bad) { off = false; await p.shot(`${which}-off`); if (await get(`!!document.querySelector('.exam-sheet .hole.bad[data-do]')`)) { await p.click('.exam-sheet .hole.bad[data-do]'); await p.wait(.4); const again = await get(`[...document.querySelectorAll('.exam-sheet [data-do^=piece]:not([disabled])')].map(b => ({ id: b.dataset.do, all: b.textContent.trim().replace(/^\\d\\s*/, '') }))`); const o = again.find(o => yes.includes(o.all.replace(/\s+/g, ' '))); if (o) { await p.click(`.exam-sheet [data-do="${o.id}"]`); await p.wait(.4); } } }
      if (s.read) { await p.click('.exam-sheet [data-do=read]'); await p.wait(1.5); } else await p.wait(.4);
    }
    await p.wait(.5);
  };

  /** A lantern (1 to 22): what it says first, its question, a wrong answer if asked, the right one. */
  const lantern = async (n, { off = false } = {}) => {
    const q = await point(`lanterns[${n - 1}]`), y = await get('game.hero.y');
    if (Math.abs(y - q.y) < .9 && Math.abs(q.x - await get('game.hero.x')) < 12) await p.go(q.x + Math.sin(q.yaw) * .9, q.z + Math.cos(q.yaw) * .9, { near: .6 }); else { await get(`game.hero.place(${q.x + Math.sin(q.yaw) * .9}, ${q.z + Math.cos(q.yaw) * .9}, ${q.yaw + Math.PI}, ${q.y + .1})`); await p.wait(.6); }
    await get(`game.hero.face(${q.x}, ${q.z})`); await p.wait(.4); ok(`lantern ${n} is at hand`, await get(`game.spot?.id === 'lantern-${n}'`), await get('game.spot?.id ?? null')); await p.act(); await p.wait(.4);
    for (let i = 0; i < 20 && !await get(`!!${Q}.lanterns.exercise && ${Q}.lanterns.goal === 'Απάντησε στο φανάρι'`); i++) { await p.act(); await p.wait(.4); }
    for (const wish of off ? [false, true] : [true]) {
      await p.wait(1.2); const k = await get(`${Q}.lanterns.exercise.answers.slice(0, 4).findIndex(a => ${Q}.lanterns.exercise.check(a) === ${wish})`); await p.choose(k + 1); await p.wait(.6); await p.shot(`lantern-${n}-${wish ? 'right' : 'wrong'}`); await read();
    }
    ok(`lantern ${n} burns`, (await mem()).lanterns?.[n - 1] > 0); await quiet();
  };

  /** Down the stairs in the rock, on foot: from the yard to the pier. */
  const climbDown = async () => {
    await get(`game.hero.place(19.2, 10.6, 0, 2)`); await p.wait(.6); await wants('λιμανάκι'); await p.shot('43a-cliff');
    for (const [x, z] of [[19.2, 13.6], [-6.3, 13.6], [-6.3, 15.7], [19.3, 15.7], [19.3, 17.8], [-6.3, 17.8], [-6.3, 20], [8, 20], [9.6, 23]]) for (let i = 0; i < 60; i++) {
      const h = await get('({ x: game.hero.x, z: game.hero.z })'), d = Math.hypot(x - h.x, z - h.z); if (d < .5) break;
      await p.look(Math.atan2(x - h.x, z - h.z) * 180 / Math.PI, 14); await p.walk(0, 1, Math.min(.5, d / 7)); if (i === 5 && z === 15.7 && x > 0) { await wants('Κατέβα ως κάτω'); await p.shot('43b-cliff'); }
    }
    ok('he is on the pier', await get(`${Q}.area === 'pier'`), await get('JSON.stringify([game.hero.x, game.hero.y, game.hero.z])'));
  };

  /* ---------- Into it ---------- */
  await p.begin();
  const keys = { 0: true, 1: true, 2: true }, order = { n: 3, text: '[0,1,2]' }, seen = { seen: true, met: true, keys, order, sent: true }, topped = { ...seen, ran: true, cover: true, halting: true, lamp: true, h: true, said: { table: true, halting: true, lefteris: true } };
  const START = { gate: null, punch: { seen: true, met: true }, top: seen, landing: topped, mirror: { ...topped, fisherMet: true, helper: true, fisher: true }, end: { ...topped, fisherMet: true, helper: true, fisher: true, mirrorMet: true, old: true, picky: true, mirror: true } };
  /* The lighthouse of the coast has been lit: without it the boat stays where it is. */
  await get(`(async () => { const { save } = await import('/src/game/save.js'); const c = save.course('k25'); const land = c.places['k25/land'] ??= {}; land.lit = { ...land.lit, lighthouse: true, tolls: true, train: true, mills: true, cable: true, lights: true }; save.keep(); })()`);
  if (START[from]) await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/tower'] ??= {}, ${JSON.stringify(START[from])}); save.keep(); })()`);
  await p.travel('k25/tower');

  const gate = async () => {
    await p.wait(1.2); await p.shot('01-gate'); await until(`game.mode === 'play'`, 20); await p.wait(.6); await p.shot('02-neck'); await wants('Πήγαινε στον πύργο');
    if (fast) return;
    await p.go(24, 0, { near: 1.5 }); await p.wait(.4); await p.go(18, 3, { near: 1.5 }); await wants('Μίλα στη Δάφνη'); await p.shot('03-yard');
    await p.use('dafni'); await p.wait(1.4); await p.shot('04-dafni'); await quiet(); heard('Είμαι τελευταία στην ουρά'); heard('παίρνεις 5 μονάδες από 25'); heard('εκεί που τρυπάνε τις κορδέλες'); ok('met', (await mem()).met);
  };
  const house = async () => {
    await to('punch', 1.8); await p.wait(.5); await quiet(); heard('Αυτός είναι ο πίνακας μιας μηχανής Turing'); await wants('πρώτης γραμμής'); await p.shot('05-punch');
    if (wrong) { await p.use('pull'); await quiet(); heard('Η κορδέλα δεν είναι έτοιμη'); ok('not sent', !(await mem()).sent); }
    const list = wrong ? [1, 0, 2] : [0, 1, 2];
    await p.use(`punch-${list[0]}`); await until('game.mem.keys'); await p.wait(.4); await p.shot('06-first'); await quiet(); await wants('1 από 3');
    if (wrong) await again();
    await p.use(`punch-${list[1]}`); await until('Object.keys(game.mem.keys).length === 2'); await p.wait(.3); await wants('2 από 3'); await p.use(`punch-${list[2]}`); await until('Object.keys(game.mem.keys).length === 3'); await p.wait(.5); await p.shot('07-whole'); await quiet(); heard('γράφουμε ⟨⟨Α⟩⟩'); if (wrong) heard('Η σειρά των γραμμών δεν πειράζει');
    await wants('Τράβα τον μοχλό: η κορδέλα'); await p.use('pull'); await p.wait(1); await p.shot('08-sent'); await quiet(); heard('μαζί γράφονται ⟨⟨M⟩⟩⟨⟨w⟩⟩'); ok('sent', (await mem()).sent); await wants('Ανέβα στην κορυφή'); await lantern(1, { off: wrong }); await lantern(7);
  };
  const crank = async () => {
    await to('granny.top', 1); await p.wait(.6); await to('reelTest', 2); await p.wait(.8); await quiet(); heard('Εγώ έκανα την ερώτηση'); await wants('μανιβέλα'); await p.shot('09-top');
    await p.go(5, -2.8, { near: .4 }); await p.wait(1.2); ok('the crank is at hand', await get(`game.spot?.id === 'crank-crank'`), await get('game.spot?.id ?? null'));
    for (let i = 0; i < 4; i++) { await p.act(); await p.wait(.6); if (i === 1) await p.shot('10-crank'); }
    ok('ran', (await mem()).ran); await p.wait(.4); await p.shot('11-halted'); await quiet(); heard('λέγεται καθολική'); heard('Γι’ αυτό δεν λέει ποτέ ΟΧΙ'); heard('πρόβλημα του τερματισμού');
  };
  const proof = async () => {
    await wants('Τράβα το πανί'); await p.use('cover'); await p.wait(.8); await quiet(); heard('το αντίθετο από την απάντηση'); await wants('0 από 2'); await p.shot('12-bench');
    if (wrong) {
      await lay('d', 'stop', 'yes'); await lay('d', 'run', 'no'); await quiet(); await p.use('yes'); await p.wait(5); await quiet(); heard('σταματάει, και σταμάτησε'); await wants('Σήκωσε την κόκκινη πλάκα'); await p.shot('w1-red');
      await again(); await to('benchD'); await p.wait(.3); await p.use('d-yes'); await p.wait(.3); await p.key('KeyQ'); await lay('d', 'run', 'yes'); await quiet(); await p.use('yes'); await p.wait(6.5); await quiet(); heard('Η D όμως τρέχει για πάντα');
      await wants('ΟΧΙ'); await p.use('no'); await p.wait(6.5); await quiet(); heard('δεν σταμάτησε. Εδώ ο Παντογνώστης είχε δίκιο'); await lift('d', 'no'); await lay('d', 'stop', 'no');
    } else {
      await lay('d', 'run', 'yes'); await wants('1 από 2'); await lay('d', 'stop', 'no'); await p.wait(.4); await p.shot('13-own'); await quiet(); heard('Και η D είναι μηχανή');
      await wants('μοχλό ΝΑΙ'); await p.use('yes'); await p.wait(3); await p.shot('14-yes'); await p.wait(3); await quiet(); heard('Η D όμως τρέχει για πάντα');
    }
    await wants('ΟΧΙ'); await p.use('no'); await p.wait(3); await p.shot('15-no'); await p.wait(2); await quiet(); heard('Η D όμως σταμάτησε'); heard('δεν είναι επιλύσιμο'); ok('halting', (await mem()).halting);
    await wants('Πάρε την τρίτη λάμπα'); if (wrong) await again(); await p.use('crate'); await p.wait(.4); await wants('Κρέμασε'); await p.shot('16-lamp'); await p.use('hook'); await p.wait(3.2); await p.shot('17-three'); await until(`game.mem.lamp`, 15); await quiet(); heard('Έτσι γράφει η εξέταση τον τερματισμό'); ok('H', (await mem()).h); await to('benchD', 4); await p.wait(.8); await p.shot('18-h');
  };
  const fisher = async () => {
    await wants('στον ψαρά'); await to('benchTwo', 2); await p.wait(.4); await speak('fisher'); await quiet(); heard('λέγεται παλίνδρομο'); await to('benchTwo'); await p.wait(.5); await quiet(); heard('Θα δείξουμε ότι ούτε αυτή'); heard('Βάλε την τελευταία πλάκα'); await p.shot('20-landing');
    if (wrong) for (const [plate, text] of [['reject', 'Η M′ δεν δέχεται καμία λέξη'], ['run', 'Τώρα η M′ δεν σταματάει ποτέ']]) { await lay('two', plate, 'last'); await quiet(); await p.use('trial'); await p.wait(3); await until(`!${Q}.busy`, 20); await quiet(); heard(text); await wants(plate === 'run' ? 'Πήγαινε στο φανάρι' : 'Σήκωσε την πλάκα της τέταρτης'); if (plate === 'run') { await p.shot('w2-both-no'); heard('Έλα μαζί μου ως το φανάρι'); await lantern(14); heard('Το ίδιο κάνεις και στον πάγκο'); await to('benchTwo'); await wants('Σήκωσε την πλάκα της τέταρτης'); } await lift('two', 'last'); }
    await lay('two', 'accept', 'last'); await quiet(); heard('Τράβα τον μοχλό'); await wants('μοχλό της δοκιμής'); await p.use('trial'); await p.wait(2); await p.shot('21-trial'); await until(`!${Q}.busy`, 20); await p.shot('22-columns'); await quiet(); heard('λέγεται αναγωγή'); ok('helper', (await mem()).helper);
    await wants('Πάρε το χαρτί'); await speak('fisher'); await p.wait(1);
    if (wrong) { await write('SEP21_3', { stop: true }); await quiet(); await wants('Συνέχισε το χαρτί'); await again(); await speak('fisher'); await p.wait(1); }
    await write('SEP21_3'); ok('the first sheet', (await mem()).fisher); await quiet();
  };
  const mirror = async () => {
    if (fast) { await to('benchTwo', 2); await speak('mirror'); await read(); await p.choose(1); await quiet(); await wants('0 από 3'); }
    else { await wants('στην καθρεφτού'); await to('benchTwo', 2); await speak('mirror'); await quiet(); heard('λέγεται συμμετρική'); await wants('με τη μηχανή του ψαρά'); await p.use('trial'); await p.wait(2); await until(`!${Q}.busy`, 20); await p.shot('30-old'); await quiet(); heard('Βγήκε ΝΑΙ και στις δύο στήλες'); }
    heard('τη 01 και την ανάποδή της'); await to('benchTwo'); await p.wait(.4); await p.shot('31-rows');
    const set = async rows => { for (const [slot, plate] of Object.entries(rows).sort()) if (await get(`${Q}.two.read()['${slot}'] !== '${plate}'`)) { if (await get(`!!${Q}.two.read()['${slot}']`)) await lift('two', slot); await lay('two', plate, slot); } };
    const pull = async () => { await p.use('trial'); await p.wait(2); await until(`!${Q}.busy`, 20); };
    if (wrong) {
      for (const [rows, text] of [[{ '01': 'if', 10: 'if', else: 'never' }, 'Θέλουμε δεξιά να δέχεται τη μία'], [{ '01': 'now', 10: 'now', else: 'never' }, 'χωρίς να τρέξει την M'], [{ '01': 'now', 10: 'never', else: 'never' }, 'λείπει η ανάποδη λέξη'], [{ '01': 'never', 10: 'never', else: 'never' }, 'είναι πάντα συμμετρική']]) { await set(rows); await pull(); await quiet(); heard(text); await wants(text.startsWith('χωρίς') ? 'φανάρι' : 'κόκκινη'); }
      await again(); await wants('Τράβα'); await to('benchTwo'); await set({ '01': 'if', 10: 'now', else: 'if' }); await pull(); await quiet(); heard('Και αυτή η M′ είναι σωστή'); ok('the usual one lies there', await get(`JSON.stringify(${Q}.two.read()) === JSON.stringify({ '10': 'if', '01': 'now', else: 'never' })`));
    } else { await set({ '01': 'now', 10: 'if', else: 'never' }); await wants('μοχλό'); await pull(); await p.shot('32-picky'); await quiet(); heard('Δεν είναι συμμετρική'); }
    ok('picky', (await mem()).picky); await wants('χαρτί από την καθρεφτού'); await speak('mirror'); await p.wait(1); await write('SEP24_3', { off: wrong }); ok('the second sheet', (await mem()).mirror); await quiet();
  };
  const end = async () => {
    await wants('Δάφνη'); await to('dafniUp', 1.4); await p.use('dafni'); await quiet(); heard('Ήρθε η σειρά μου'); ok('daphne', (await mem()).daphne); await wants('Ανέβα με τη Δάφνη');
    await to('dafniTop', 1.4); await p.wait(1); await wants('Μίλα στη Δάφνη'); await p.use('dafni'); for (let i = 0; i < 40 && !await get(`${Q}.film === 'Δες ποια λάμπα θα ανάψει'`); i++) { await p.act(); await p.wait(.3); } await p.wait(3.2); await p.shot('40-third'); for (let i = 0; i < 40 && !await get(`${Q}.film === 'Ο ήλιος δύει'`); i++) { await p.act(); await p.wait(.3); } await p.wait(2.6); await p.shot('41-sun'); await until('game.mem.night', 20); await quiet(); heard('Έδυσε επιτέλους'); await p.wait(8); await p.shot('42-night');
    await wants('λιμανάκι'); if (wrong) await again(); await climbDown(); await wants('Μπες στη βάρκα'); await p.shot('43-pier'); await p.use('fisher'); await quiet();
    if (wrong) { await get('delete game.shared.lit.lighthouse'); await p.use('boat'); await quiet(); heard('Ο φάρος της Ακτής είναι σβηστός'); await wants('Άναψε τον φάρο'); await get('game.shared.lit.lighthouse = true'); await p.wait(.3); }
    await p.use('boat'); await p.wait(4); await p.shot('44-boat'); await p.turn(150, 0); await p.wait(4); await p.shot('45-back'); await p.wait(4.6); await p.shot('46-lids'); await until(`game.name === 'k25'`, 20); await p.wait(3); await p.shot('47-awake'); await read();
  };
  const order_ = fast ? [gate, mirror, async () => { await wants('Ανέβα στην κορυφή του πύργου'); await to('cover', 1); await p.wait(.5); await quiet(); }, proof, end] : [gate, house, crank, proof, fisher, mirror, end];
  const at = fast ? 0 : { gate: 0, punch: 1, top: 2, landing: 4, mirror: 5, end: 6 }[from];
  for (const step of order_.slice(at)) await step();
};

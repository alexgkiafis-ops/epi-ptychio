/* Plays the end of the story (docs/world.md, «Το τέλος», docs/places/hall.md): from the boat of the tower, in the dark, to the first line of the exam, and what
   follows when the exam is passed. What is remembered before the boat is put there first.
     tools/turn.sh node tools/play.mjs tools/play/ending.mjs /tmp/ending [--from=boat|class|yard|after] [--keys] [--phone] [--size=390x844]
   boat    over the bay, the eyelids, the class awake, the board, the scarf, the door of the amphitheatre before the arcade, the exam
   class   the same from the moment he wakes up       yard   from the scarf on       after   he has passed: grandma again, his story, and his chair: the country at night
   --keys  he writes on the board with E held down, and not with the mouse */
export default async p => {
  const { ok } = p, from = p.options.from ?? 'boat', byKey = 'keys' in p.options, get = c => p.run(c), goal = async () => (await p.state()).goal?.text ?? null, said = async () => (await p.read()).map(l => l.text);
  const at = PARTS => ['boat', 'class', 'yard', 'after'].indexOf(from) <= ['boat', 'class', 'yard', 'after'].indexOf(PARTS);
  const there = (name, secs = 30) => p.until(`game.name === '${name}' && game.mode === 'play'`, secs), wants = async part => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); };
  const heard = (lines, part) => ok(`«${part}»`, lines.some(t => t.includes(part)), lines.join(' | '));
  const TOWER = { seen: true, met: true, keys: { 0: true, 1: true, 2: true }, order: { n: 3, text: '[0,1,2]' }, sent: true, ran: true, cover: true, halting: true, lamp: true, h: true, fisherMet: true, helper: true, fisher: true, mirrorMet: true, old: true, picky: true, mirror: true, daphne: true, night: true,
    said: { table: true, halting: true, lefteris: true }, lanterns: { 0: 1, 3: 1, 7: 2 }, at: { n: 9, text: 'pier' } };
  /* a lamp as somebody draws it who has never held chalk */
  const LAMP = Array.from({ length: 26 }, (_, i) => { const a = -1.4 + i * .262; return [2.865 + Math.cos(a) * .15 * (1 + .07 * Math.sin(3 * a)), .995 + Math.sin(a) * .15 * (1 + .05 * Math.cos(2 * a + 1))]; });

  await p.begin();
  await get(`(async () => {
    const { save } = await import('/src/game/save.js'), { SEATS } = await import('/src/courses/k25/class/seats.js'), c = save.course('k25'), P = c.places, put = (k, v) => Object.assign(P[k] ??= {}, v);
    SEATS.forEach((s, i) => { c.saved[s.id] ??= 1000 + i; }); for (const a of ['june-1a', 'june-2a', 'june-2b', 'june-3', 'sept21-3', 'sept24-3', 'sunset']) c.awards[a] ??= 2000;
    put('k25/coast', { seen: true, hill: 'told', met: true, bridge: true, sheet: true, road: { 0: true, 1: true, 2: true, 3: true } }); put('k25/plain', { road: { 0: true, 2: true, 5: true } }); put('k25/mountain', { road: { 1: true, 4: true } });
    put('k25/land', { lit: { lighthouse: true, tolls: true, train: true, mills: true, cable: true, lights: true, tower: true, sun: true }, books: { words: 2, automaton: 2, memory: 1, pumping: 2, stack: 1, turing: 1, halting: 2 } });
    put('k25/tower', ${JSON.stringify(TOWER)}); put('k25', { slept: true, back: true }); c.at = 'k25/tower'; Object.assign(save.course('campus').places.yard ??= {}, { told: true, pack: true });
    ${at('class') ? '' : `put('k25', { end: true, twelve: true, answered: true, text: ${JSON.stringify(JSON.stringify([LAMP.map(q => q.map(v => +v.toFixed(3)))]))} }); put('k25/tower', { home: true });`}
    ${from === 'after' ? `Object.assign(save.course('campus').places.yard, { scarf: true, scarfTold: true }); c.awards.passed = 3000; put('k25/hall', { met: true, metExam: true, rules: true, exam: true, ended: true, done: [{ paper: '2026-06', n: 1, points: 62.5, parts: [15, 10, 2, 1, 12, 22.5], secs: 900, exam: true }] });` : ''}
    save.keep();
  })()`);

  if (from === 'boat') {
    await p.travel('k25/tower'); await p.wait(2.4); await p.shot('01-pier'); await wants('βάρκα');
    await p.use('boat'); await p.wait(4); await p.shot('02-boat'); await p.until(`game.name === 'k25'`, 40);
  } else if (at('class')) await get(`game.travel('k25', { from: 'k25/tower', with: { end: true } }); 0`);
  if (at('class')) {
    await p.until(`game.name === 'k25' && game.mode === 'scene'`, 30);
    for (let i = 0; i < 4; i++) { await p.wait(.75); await p.shot(`03-eyes-${i}`); }
    await p.act(); await p.wait(.1); await p.act();
    for (let i = 0; i < 3; i++) { await p.wait(1.1); await p.shot(`04-awake-${i}`); }
    await p.wait(1.6); await p.shot('05-asked'); heard(await said(), 'Έλα στον πίνακα');
    await p.wait(1.2); await p.shot('06-free'); await wants('Πήγαινε στον πίνακα');
    ok('all twelve are awake', await get('game.place.count') === 12); ok('Δάφνη sits at the desk beside his', await get(`game.spots.some(s => s.id === 'seat-sink' && s.reach > 0)`));
    /* closing the page here loses nothing: the door leads into the same moment */
    if (byKey) { await p.reload(); await p.begin(); await p.travel('k25'); await p.wait(2); await p.shot('06-again'); heard(await said(), 'Έλα στον πίνακα'); await wants('Πήγαινε στον πίνακα'); } else await p.walk(-1, -.2, .7);
    await p.use('blackboard'); await p.wait(2); await p.shot('07-lamp'); await wants('τρίτη λάμπα');
    const px = ([x, y]) => get(`(() => { const c = game.view.camera, v = c.position.clone().set(${x} - 3, 2.42 - ${y}, -4.44).project(c), r = document.getElementById('view').getBoundingClientRect(); return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)]; })()`);
    if (byKey) { await p.key('KeyE', .8); await p.shot('08-half'); await p.key('KeyE', 1.6); await p.wait(1.4); await p.shot('09-words'); await p.key('KeyE', .9); await p.shot('10-some'); await p.key('KeyE', 1.6); }
    else {
      for (let i = 0; i + 2 < LAMP.length; i += 2) { await p.drag(await px(LAMP[i]), await px(LAMP[i + 2])); if (i === 12) await p.shot('08-half'); if (await get(`/Γράψε/.test(document.querySelector('.goal')?.textContent ?? '')`)) break; }
      await p.wait(1.4); await p.shot('09-words'); await wants('ΔΕΝ ΓΝΩΡΙΖΩ');
      await p.drag(await px([.9, .985]), await px([1.65, .96])); await p.wait(.5); await p.shot('10-some'); await p.drag(await px([1.62, .985]), await px([2.52, .99]));
    }
    await p.wait(1); await p.shot('11-written'); await p.wait(2.6); await p.shot('12-right');
    const lines = []; for (let i = 0; i < 3; i++) { await p.act(); await p.wait(.1); await p.act(); await p.wait(1.6); if (i < 2) await p.shot(`13-line-${i}`); } lines.push(...await said());
    for (const t of ['Μηχανή που απαντάει σωστά σε όλα δεν υπάρχει', 'η καλύτερη μηχανή λέει μόνο ΔΕΝ ΓΝΩΡΙΖΩ', 'στο αμφιθέατρο']) heard(p.heard.map(l => l.text), t);
    await p.wait(1); await p.shot('14-over'); await wants('Βγες στην αυλή'); ok('his answer is kept', JSON.parse(await get('game.mem.text')).length > 0 && await get('game.mem.answered'));
    await p.use('blackboard'); await said(); await p.use('blackboard'); heard(await said(), 'έγραψα εγώ'); await p.use('professor').catch(() => {}); await said();
    await p.go(0, 2.9); await p.walk(0, 0, .1); await p.look(0, 5); await p.shot('15-door'); await p.go(0, 4.4, { near: .4 }).catch(() => {}); await p.walk(0, 1, .8).catch(() => {}); await there('yard');
  } else if (at('yard')) { await get(`game.travel('k25'); 0`); await there('k25'); await p.wait(.4); await get(`game.travel('yard'); 0`); await there('yard'); }

  if (at('yard')) {
    await p.wait(1); await p.shot('20-yard'); await wants('τελείωσε το κασκόλ'); ok('the old pile is where it always was', await get(`game.place.world.solids.some(s => s.tag === 'desks')`));
    await p.use('granny'); await p.wait(1.4); await p.shot('21-tells'); const l = await said(); heard(l, 'Είναι για σένα'); await wants('Πάρε το κασκόλ');
    await p.walk(0, -1, .5); await p.look(40, 6); await p.wait(.7); await p.shot('22-holds'); await p.use('granny'); await p.wait(.3); await p.shot('23-flies'); await p.wait(.75); await p.shot('24-his'); await p.wait(1.2);
    ok('he wears it', await get('game.mem.scarf')); await wants('αμφιθέατρο: η πράσινη πόρτα'); await p.use('granny'); heard(await said(), 'Σου πάει πολύ');
    await p.go(13.3, 8.2); await p.look(0, 3); await p.wait(.5); await p.shot('26-door');
    await p.use('hall'); await there('k25/hall'); await p.wait(1.2); await p.shot('27-hall'); ok('the class sits there', await get('game.place.probe.room.sitters.length') === 12);
    await p.use('proctor'); await p.wait(1.6); await p.shot('28-exam'); heard(await said(), 'η εξέταση αρχίζει τώρα');
    /* He is remembered with the scarf, also after the page was closed, on the first picture of the game. */
    await p.reload(); await p.wait(1); await p.shot('29-title'); await p.begin(); await p.wait(1); await wants('αμφιθέατρο: η πράσινη πόρτα');
    await p.use('hall'); await there('k25/hall'); await p.wait(1); await p.shot('30-upper'); ok('the upper door leads to the same exam', await get('game.place.probe.mem.exam || game.place.probe.room.sitters.length === 12'));
  }
  if (from === 'after') {
    await p.travel('k25/hall'); await p.wait(.4); await get(`game.travel('yard', { with: { door: 'down' } }); 0`); await there('yard'); await p.wait(1); await p.shot('40-out'); await wants('Μίλα στη γιαγιά');
    await p.use('granny'); await p.wait(1); await p.shot('41-asks'); await p.act(); await p.wait(.1); await p.act(); await p.wait(1); await p.shot('42-sheet'); heard(await said(), 'Μπράβο'); await p.wait(.8); await p.shot('43-story');
    ok('his story', /62,5 στα 100/.test((await p.state()).panel ?? await get(`document.querySelector('.hud').textContent`))); await p.key('KeyF'); await p.wait(.4); await wants('Γράψε άλλο φύλλο');
    for (let i = 0; i < 2; i++) { await p.use('granny'); console.log(JSON.stringify(await said())); }
    await p.use('k25'); await there('k25'); await p.wait(1); await p.shot('44-class'); await p.use('chair'); await there('k25/tower', 40); await p.wait(3.2); await p.shot('45-night'); console.log(await p.state());
    await get(`game.travel('k25'); 0`); await there('k25'); await p.wait(3); await p.shot('46-chair'); await wants('Μίλα στην τάξη');
    for (const r of ['k25/coast']) { await p.travel(r); await p.wait(3); await p.shot('47-coast-night'); await p.look(270, 0); await p.wait(.6); await p.shot('48-coast-west'); }
  }
};

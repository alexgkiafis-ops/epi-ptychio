/* Plays the test bench (src/courses/k25/demo) from beginning to end: every thing that docs/engine.md promises to a place has to happen,
   seen from the outside as a player sees it. Run it after any change to the shared code, on a computer and on both kinds of phone.
     tools/turn.sh node tools/play.mjs tools/play/demo.mjs /tmp/demo [--phone] [--size=390x844] */
import { join } from 'node:path';
import { sleep } from '../browser.mjs';

export default async p => {
  const { ok, phone } = p, get = code => p.run(code), hero = 'game.hero', probe = 'game.place.probe';
  const words = said => said.map(l => l.text).join(' ');
  /* What the body and the speakers have done since the last time. */
  const events = async () => { const l = await get('game.log.splice(0).map(e => e.type)'); return new Set(l); }, sounds = async () => new Set(await get('rang.splice(0)'));

  /* ---------- In, by the address ---------- */
  await p.run(`history.replaceState(null, '', '?place=k25/demo')`);
  await p.reload();
  const listen = () => get(`window.rang = []; { const { play } = game.audio; game.audio.play = (n, o) => { rang.push(n); return play(n, o); }; } 0`);
  await listen();
  await p.begin();
  await p.until('game.name === "k25/demo" && game.mode !== "travel"');
  ok('?place= goes straight there', await get('game.name') === 'k25/demo');
  let s = await p.state();
  ok('start(from) ran, and its scene has the player', s.mode === 'scene' && !!s.bars && s.memory.visits === 1, `${s.mode}, from ${await get('game.place.from')}`);
  await p.wait(1.2); await p.shot('01-scene');
  const intro = await p.read();
  ok('a scene speaks for somebody, and as a thought', intro.some(l => l.who === 'Ο Πορτιέρης') && intro.some(l => !l.who), `${intro.length} lines`);
  s = await p.state();
  ok('and gives the player back', s.mode === 'play' && !s.bars);
  ok('a free scene goes on beside the player', s.scenes.some(c => c.id.includes('stroll')));
  ok('the goal: one sentence at the top left, and an arrow for where', /μοχλό/.test(s.goal?.text ?? '') && !!s.goal.mark && p.goals.length > 0, JSON.stringify(s.goal));

  /* ---------- Labels, characters, what the body does ---------- */
  await p.look(230, 25); await p.shot('02-labels');
  s = await p.state();
  ok('on the floor: two states and the letters of their arrows, large enough to read', ['q_0', 'q_1', 'a', 'b'].every(t => s.written.some(l => l.text === t && l.size > 10)), s.written.map(l => `${l.text} ${l.size}`).join(', '));
  const mouse = () => get(`[${probe}.mouse.x, ${probe}.mouse.z]`), was = await mouse();
  await p.wait(.5);
  const now = await mouse();
  ok('a character walks', Math.hypot(now[0] - was[0], now[1] - was[1]) > .02 || await get(`${probe}.laps > 0`));
  await p.go(3, 0); await p.walk(0, 0, .1); await p.look(90, 9); await p.walk(0, 1, 1.4);
  ok('on.insist answers whoever pushes the gate', words(await p.read()).includes('Κλειδωμένη'));
  await p.go(1, 1.6); await p.look(90, 9); await p.walk(0, 1, 1);
  ok('bump: the porter feels the player, and stands firm', await get(`${probe}.bumps`) > 0 && Math.abs(await get(`${probe}.porter.x`) - 2.9) < .05);
  await p.go(0, 2); await events(); await sounds(); await p.jump();
  const jumped = await events();
  ok('on.jump and on.land', jumped.has('jump') && jumped.has('land'));

  /* ---------- The page is closed in the middle of the gate, and then the whole of it ---------- */
  await p.use('lever'); await p.wait(1.8);
  ok('the gate is on its way', (await p.state()).mode === 'scene' && await get(`${probe}.caught.x`) < 6.3);
  await p.reload(); await listen(); await p.begin();
  await p.until('game.name === "k25/demo" && game.mode === "play"');
  s = await p.state();
  ok('left in the middle, it has not happened: she is locked up, and the lever is there', !s.memory.open && await get('game.progress("k25").saved') === 0 && await get(`${probe}.caught.x`) > 6.3 && await get('game.spots.find(s => s.id === "lever").when()'));
  await events();
  await p.use('lever');
  await p.wait(.7); await p.shot('03-gate');
  ok('the beak pecks before it happens', (await events()).has('peck'));
  const freed = await p.read();
  ok('the scene ends with the freed one speaking', words(freed).includes('αμφιθέατρο'));
  await p.wait(.3);
  s = await p.state(); await p.shot('04-toasts');
  /* Which award the bench gives is its own business, but the course has to know it: a bare id is nothing for a player. */
  const honour = await get(`Promise.all([import('/src/game/save.js'), import('/src/game/places.js')]).then(([s, p]) => { const id = Object.keys(s.save.course('k25').awards)[0]; return { id, name: p.COURSES.k25.awards[id]?.name ?? null }; })`);
  ok('the course knows the award', !!honour.name, honour.id);
  ok('rescue and award are told, with their names', s.toasts.some(t => t.includes('Λένα')) && !!honour.name && s.toasts.some(t => t.includes(honour.name)), s.toasts.join(' | '));
  const rang = await sounds();
  ok('and heard, with the sounds of the scene', ['lever', 'gate', 'rescue', 'award', 'peck'].every(n => rang.has(n)), [...rang].join(' '));
  ok('the memory has it', s.memory.open);
  ok('one more is back in class', (await get('game.progress("k25").saved')) === 1);
  await p.go(6, 0);
  ok('the way is open', (await get(`${hero}.x`)) > 5.5);
  await p.use('freshman');
  const one = await p.read(); await p.use('freshman'); const two = await p.read();
  ok('a list is said one by one', words(one).includes('Ευχαριστώ') && words(two).includes('πού είναι'));

  /* ---------- The porter: a question, a shove, and the same scene again ---------- */
  await p.use('porter');
  let said = await p.read();
  ok('a question with its mathematics', said.ask?.options.length === 2, said.ask?.text);
  await p.shot('05-question');
  await events();
  const from = await get(`${hero}.x`);
  await p.until('!game.ui.typing'); await p.choose('Περνάει'); await p.wait(.5); await p.shot('06-shove');
  await p.read();
  ok('push and hurt: knocked away', (await events()).has('knock') && from - await get(`${hero}.x`) > 1, `${(from - await get(`${hero}.x`)).toFixed(1)} m`);
  await p.use('porter');
  ok('a scene that was seen can be skipped', !!(await p.state()).bars?.skip);
  await p.skip();
  ok('but never its question', !!(await p.state()).asking);
  await p.until('!game.ui.typing'); await p.choose(2); await p.wait(.4);
  await p.read(); await p.wait(.4);
  ok('s.walk sends the pigeon', await get(`Math.hypot(${hero}.x - 1.1, ${hero}.z - 1.6) < .5`), await get(`[${hero}.x.toFixed(1), ${hero}.z.toFixed(1)].join()`));
  const level = await get('game.camera.pitch'); await p.turn(20, 0);
  ok('after a question a turn to the side is only that', Math.abs(await get('game.camera.pitch') - level) < .01, `${((await get('game.camera.pitch') - level) * 180 / Math.PI).toFixed(1)}°`);
  ok('both answers are remembered', JSON.stringify((await p.state()).memory.answers) === '{"0":true,"1":true}');

  /* Beak to nose: whoever speaks takes a step back, so that his face is free and the pigeon stays in the picture with him. */
  await p.warp(2.2, 1.6, 90); await p.use('porter'); await p.wait(1.2); await p.shot('06-close');
  const shown = () => get(`(() => { const h = ${hero}; return game.place.scene.children.filter(o => !o.isLight && o.visible && Math.hypot(o.position.x - h.x, o.position.z - h.z) < .05).length; })()`);
  const apart = await get(`(w => Math.hypot(w.x - ${hero}.x, w.z - ${hero}.z))(game.spots.find(s => s.id === 'porter').who)`);
  ok('from close by he takes a step back, and both are in the picture', apart > 1.34 && await shown() === 2, `${apart.toFixed(2)} m`);
  await p.until('!game.ui.typing'); await p.choose(2); await p.wait(1.4);
  ok('and it is still there when it steps away', await shown() === 2);
  await p.read(); await p.wait(.4);

  /* ---------- Carrying and throwing ---------- */
  await p.use('box'); await p.wait(.4);
  ok('carry: it is on the head', await get(`${hero}.carrying === ${probe}.crate`));
  await p.walk(1, 0, .4); await p.shot('07-carry');
  await p.use('heap'); await p.wait(1.6);
  s = await p.state();
  ok('throw: it lands, the heap counts it, title() follows', s.memory.boxes === 1 && await get(`${hero}.carrying`) === null && await get('game.place.spots.find(s => s.id === "heap").title()') === 'Στοίβα (1)');
  const flown = await events();
  ok('carry, throw and drop are told', ['carry', 'throw', 'drop'].every(n => flown.has(n)), [...flown].join(' '));

  /* ---------- The machine: lost, lost, stuck, a note, won ---------- */
  await p.use('machine'); await p.wait(.8);
  s = await p.state(); await p.shot('08-machine');
  ok('a panel with a word and buttons', /abb/.test(s.panel) && /Διάβασε/.test(s.panel), s.panel?.replace(/\n/g, ' '));
  ok('game.frame looks down from higher', s.camera.pitch > 35, `${s.camera.pitch}°`);
  ok('and the names of the states can still be read, on any screen', ['q_0', 'q_1', 'b'].every(t => s.written.some(l => l.text === t && l.size > 10)), s.written.map(l => `${l.text} ${l.size}`).join(', '));
  await p.go(-1.8, 1.6, { near: .2 }); await p.key('KeyR'); await p.wait(.4); await p.shot('09-wrong');
  ok('the wrong state shows it', (await p.state()).written.some(l => l.text === 'q_1' && l.colour === '#c22a16'));
  ok('a loss is written down', await get(`import('/src/game/save.js').then(m => !!m.save.course('k25').skills['@k25/demo/machine'])`));
  ok('one loss is not stuck', await get(`${probe}.trouble`) === null);
  await p.wait(1);
  await p.use('machine'); await p.go(-1.8, 1.6, { near: .2 }); await p.key('KeyR'); await p.wait(.4);
  const trouble = await get(`${probe}.trouble`);
  ok('two are: the skill, and the mistake that was made', trouble?.skill === 'dfa-run' && trouble.trap?.sign.startsWith('Για L(M) δίνει'), JSON.stringify(trouble));
  s = await p.state();
  ok('the note is told', s.toasts.some(t => /Τρέχω ένα αυτόματο/.test(t)), s.toasts.join(' | '));
  await p.read(); await p.wait(1);
  await p.use('machine'); await p.go(-5, 1.6, { near: .2 }); await sounds();
  await p.key('KeyR'); await p.go(-1.8, 1.6, { near: .2 }); await p.key('KeyR'); await p.key('KeyR'); await p.wait(.2); await p.shot('10-right');
  const read = await sounds();
  ok('sounds of its own', ['read-G4', 'read-Bb4', 'plate'].every(n => read.has(n)), [...read].join(' '));
  await p.wait(2);
  s = await p.state();
  ok('the word was read to the end, the panel is gone', s.memory.words === 1 && !s.panel, s.panel ?? '');
  ok('and the win is written down', await get(`import('/src/game/save.js').then(m => m.save.course('k25').skills['dfa-state-meaning'].won === 2)`));

  /* ---------- The other pieces, a frame that stands still ---------- */
  await p.use('bench'); await p.wait(1);
  await p.key('KeyT'); await p.wait(.3);
  s = await p.state(); await p.shot('11-pieces');
  ok('a tape and a stack', /Ταινία/.test(s.panel) && /Στοίβα/.test(s.panel) && /κελί 3/.test(s.panel), s.panel?.replace(/\n/g, ' '));
  const eye = () => get('game.view.camera.position.toArray().map(v => +v.toFixed(2)).join()'), still = await eye();
  await p.walk(0, 1, .4);
  ok('the frame stands still while the player walks', await eye() === still, still);
  await p.key('KeyT'); await p.key('KeyT'); await p.wait(1);
  ok('and goes back', !(await p.state()).panel && await eye() !== still);

  /* ---------- Frozen, slowed down, a key of the place ---------- */
  await p.use('cold'); await p.wait(.3);
  const x = await get(`${hero}.x`);
  ok('freeze', await get(`${hero}.frozen`) === true); await p.walk(1, 0, .5);
  ok('nobody walks while frozen', Math.abs(await get(`${hero}.x`) - x) < .05); await p.shot('12-frozen');
  await p.wait(1);
  ok('then slower, and sad', await get(`${hero}.speed === .5 && ${hero}.doing === 'sad'`));
  await p.wait(2.5);
  ok('and as before', await get(`${hero}.speed === 1 && !${hero}.frozen && !${hero}.doing`));
  await p.use('cold'); await p.travel('gallery'); await p.travel('k25/demo');
  let slow = 0;
  for (let i = 0; i < 8; i++) { await p.wait(.25); if (await get(`${hero}.speed !== 1 || !!${hero}.doing`)) slow++; }
  ok('whoever leaves while frozen is well when he comes back', !slow, slow ? `${slow} of 8 times` : '');
  if (!phone) { await p.key('KeyG'); ok('on.key', await get('game.place.on.last') === 'KeyG'); }

  /* ---------- Music and air. They are made in real time, in the background ---------- */
  for (let i = 0; i < 100 && !await get('!!game.audio.beat'); i++) await sleep(200);
  const beat = await get('game.audio.beat && { ...game.audio.beat }');
  ok('the music of the place plays, and has a beat', beat?.bar === 4 && Math.abs(beat.secs - 60 / 92) < .001, JSON.stringify(beat));
  await sleep(400);
  ok('which goes on', await get('game.audio.beat?.at') > beat?.at);

  /* ---------- Somebody leaves for good ---------- */
  const solids = await get('game.place.world.solids.length');
  await get(`${probe}.leave(), 0`); await p.wait(.2);
  ok('remove takes the solid and the label along', await get('game.place.world.solids.length') === solids - 1 && !(await p.state()).labels.some(l => /a\^n/.test(l.text)));

  /* ---------- The notebook ---------- */
  if (phone) { await p.key('KeyP'); await p.wait(.4); await p.click('[data-book=notes]'); } else await p.key('KeyN');
  await p.wait(.5);
  s = await p.state(); await p.shot('13-notebook');
  ok('the note is in the notebook, with an example for and against', /Τρέχω ένα αυτόματο/.test(s.menu) && /στην εξέταση/.test(s.menu) && await get(`document.querySelectorAll('.entry .yes').length > 0 && document.querySelectorAll('.entry .no').length > 0`));
  await p.click('Πρόοδος'); await p.wait(.4); await p.shot('14-progress');
  s = await p.state();
  ok('and the progress has who came back', /Λένα/.test(s.menu) && !!honour.name && s.menu.includes(honour.name));
  await p.run('game.ui.book(null), game.mode === "menu" && game.resume(), 0'); await p.wait(.4);
  ok('back to the game', (await p.state()).mode === 'play');

  /* ---------- Out and in again ---------- */
  await p.use('gallery');
  ok('travel to another place', (await p.state()).place === 'gallery');
  await p.wait(.5); await p.shot('15-gallery');
  s = await p.state();
  ok('nothing of the old place stays on the screen', ![...s.labels, ...s.written].some(l => /q_|a\^n/.test(l.text)));
  await p.run(`void game.travel('k25/demo')`); await p.until('game.name === "k25/demo" && game.mode === "play"');
  ok('spawn(from): in by the door of the gallery', await get(`${hero}.x > 6 && game.place.from === 'gallery'`));
  s = await p.state();
  ok('the world is as he left it, and once is once', s.memory.visits === 4 && !s.scenes.some(c => /hello/.test(c.id)) && await get('!game.place.world.solids.some(s => s.barrier === "gate")'));
  if ((await p.state()).place === 'k25/demo') { await p.go(.85, 4.6); await p.look(0, 9); await p.walk(0, 1, .6); await p.until('game.name === "yard" && game.mode !== "travel"', 5); }
  await p.wait(1);
  ok('exit: over the threshold into the yard, along the wall too', await get('game.name') === 'yard' && await get('Math.abs(game.hero.x - 5) < 2'));
  ok('the old desks lie in the yard as ever', await get(`game.place.world.solids.some(s => s.tag === 'desks')`));
  /* Whoever has ever been beyond the yard has his bag, and with it the book, also if he has never spoken to her (content/bag.js). That she gives it to whoever begins is played in yard.mjs. */
  ok('whoever comes back from there has his bag, and she sends him to the class', await p.run("import('/src/content/bag.js').then(m => m.hasBag())") && /Κ25/.test((await p.state()).goal?.text ?? ''), (await p.state()).goal?.text);
  await p.use('granny'); await p.read();
  /** In class he sits down in his own chair, and falls asleep: that is the way to where he was. */
  const asleep = async () => { await p.use('k25'); await p.wait(.8); await p.read(); await p.use('chair'); await p.wait(.5); await p.read(); await p.until('game.name === "k25/demo" && game.mode === "play"', 60).catch(() => {}); await p.wait(.5); };
  await asleep();
  ok('the chair in class leads back to where he was', (await p.state()).place === 'k25/demo');

  /* ---------- Another day, another computer ---------- */
  await p.save('progress.json');
  await p.run(`history.replaceState(null, '', location.pathname)`);
  await p.load(join(p.folder, 'progress.json'));
  await p.begin();
  ok('it always starts in the yard', await get('game.name') === 'yard');
  await asleep();
  s = await p.state();
  ok('and resumes there, with everything', s.place === 'k25/demo' && s.memory.open && s.memory.boxes === 1 && s.memory.words === 1 && s.memory.visits === 6, JSON.stringify(s.memory));
  await get(`game.say({ who: 'Δοκιμή', text: 'Αυτό ειπώθηκε πριν φύγει.' }), 0`);
  await p.travel('k25'); await p.wait(.6);
  said = await p.read();
  ok('travel begins a new count of lines', !words(said).includes('πριν φύγει') && p.heard.some(l => l.text.includes('πριν φύγει')), words(said));
  ok('the one who was freed sits in class', await get('game.place.count') === 1 && await get('game.spots.some(s => s.id === "seat-loop")'));
  await p.use('seat-loop'); await p.wait(.5); await p.shot('16-class');

  /* ---------- Whoever is stuck: the same room once more, or out of it. The two rows of the menu ---------- */
  await p.read(); await p.travel('k25/demo'); await p.wait(.5);
  s = await p.state();
  ok('the goal follows what is remembered', /Πέρνα από την πύλη/.test(s.goal?.text ?? ''), JSON.stringify(s.goal));
  await get('game.pause()'); await p.wait(.4);
  const menu = (await p.state()).menu ?? '';
  ok('the menu offers both, and says what each costs', /Ξεκίνα πάλι αυτό το δωμάτιο/.test(menu) && /Βγες από εδώ/.test(menu) && /μόνο ό,τι έκανες εδώ/.test(menu), menu.slice(0, 200));
  await p.shot('17-menu');
  await p.click('.pause .again'); await p.until('game.name === "k25/demo" && game.mode !== "travel" && game.mode !== "menu"', 20); await p.wait(.5);
  s = await p.state();
  ok('restart(): what was done in this room is forgotten, and nothing else', s.place === 'k25/demo' && s.memory.open && !s.memory.boxes && !s.memory.words && Math.hypot(s.at.x, s.at.z - 3.6) < .6 && await get('game.progress("k25").saved') === 1, JSON.stringify(s.memory));
  await p.read(); await get('game.pause()'); await p.wait(.4); await p.click('.pause .out'); await p.until('game.name === "yard" && game.mode === "play"', 20); await p.wait(.4);
  ok('«Βγες από εδώ»: out through its exit, and the goal of the room goes with it', !/πύλη/.test((await p.state()).goal?.text ?? ''), JSON.stringify((await p.state()).goal));

  const odd = p.page.logs.filter(l => !/AudioContext was not allowed|GPU stall|GL Driver|\[vite\]/.test(l));
  ok('nobody complained in the console', !odd.length, odd.slice(0, 5).join(' | '));
};

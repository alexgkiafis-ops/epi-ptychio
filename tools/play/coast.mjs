/* Plays the coast (docs/places/coast.md, 6) from the hill to the sheet of June 2026. Three ways:
     tools/turn.sh node tools/play.mjs tools/play/coast.mjs /tmp/coast [--way=intended|mistakes|fast] [--phone] [--size=390x844] [--limit=600] [--from=title|light|tolls|sheet] [--breaks]
   intended   as the design has it: every step, every line read
   mistakes   the plate with another letter, the arrow to the wrong disc, stopping on the double ring too early, a word that took the other lamp, levers
              before there is an arrow, ten wrong machines at the tolls, two failures and the lantern, a reload in the middle of everything
   fast       straight from the balcony to the tolls, right at the first pull
   --breaks   leaves, reloads and starts again before every part
   --from     begins at the start screen, or later, with what is remembered by then. What has to happen is checked in game.mem. The pictures are for the eye. */
export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from ?? (way === 'fast' ? 'tolls' : 'start'), P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  const said = [], read = async () => { const l = (await p.read()).map(o => o.text); said.push(...l); for (const t of l) if (/Λάθος/.test(t)) ok('nobody says «Λάθος»', false, t); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-4).join(' | '));
  const wants = async (part, at) => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); if (at !== undefined) ok(`  and its arrow is there`, !!(await p.state()).goal?.mark === at); };
  const where = (id, o) => get(`${P}.F['${id}'].where(${JSON.stringify(o)})`), to = async (id, o, near = .45) => { const w = await where(id, o); p.still = await get(`${P}.F['${id}'].inside(game.hero.x, game.hero.z, .4)`); await p.go(w.x, w.z, { near }); p.still = false; await p.wait(.15); };
  /** On a floor nobody turns the camera: what is written there stays upright. */
  const use = async (id, floor) => { p.still = await get(`${P}.F['${floor}'].inside(game.hero.x, game.hero.z, .4)`); await p.use(id); p.still = false; };
  const until = (code, secs = 15) => p.until(code, secs), quiet = async () => { for (let i = 0; i < 8; i++) { await read(); await p.wait(.3); if (!await get(`${P}.talking`)) return; } };
  /** One arrow with the feet: the plate, and the disc at its point. */
  const rail = async (id, q, l, r) => { await to(id, { plate: [q, l] }, .2); await to(id, { state: r }, .6); await p.wait(.2); };
  const carry = async (id, q, l, r) => { await use(`${id}-${q}-${l}`, id); await p.wait(.3); ok(`holds ${l} of ${q}`, await get(`!!${P}.F['${id}'].held`)); await to(id, { state: r }, .5); await p.act(); await p.wait(.4); ok(`${q} ${l} → ${r}`, await get(`!${P}.F['${id}'].held && ${P}.F['${id}'].machine.moves.some(m => m.join() === '${q},${l},${r}')`)); };
  const centre = async (id, q) => { await p.use(`${id}`.concat('-', q)); };
  const push = async () => { await p.use('bar'); await p.wait(1.4); }, coin = async () => { await p.use('slot'); await p.wait(1.4); };

  /* ---------- Into it ---------- */
  if (from !== 'title') { await p.begin(); await get(`import('/src/content/bag.js').then(m => m.takeBag(game))`); }
  if (from !== 'start' && from !== 'title') {
    const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, start = { seen: true, met: true, pier: true, hands: 4, rails, letters: true, ribbon: true, walked: 6 };
    const m = way === 'fast' ? { seen: true } : from === 'walk' ? { ...start, walked: 0 } : from === 'light' ? start : { ...start, lamp: true, wish: from === 'sheet', bridge: from === 'sheet', tries: from === 'sheet' ? 1 : 0 };
    await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/coast'] ??= {}, ${JSON.stringify(m)}); save.keep(); })()`);
  }
  if (from !== 'title') await p.travel('k25/coast');

  const balcony = async () => {
    await p.wait(1.5); await p.shot('01-dark'); await p.wait(3); await p.shot('01-lying'); await wants('Σήκω');
    await p.walk(0, 1, .3); await p.wait(1); await p.shot('02-hill'); await wants('Μίλα στη γιαγιά', true); await p.use('granny'); await p.wait(.6); await p.shot('02b-granny'); await quiet(); heard('Θα πάω ως τον πύργο του');
    await wants('Κατέβα στην πλατεία', true); ok('she goes down', (await mem()).hill === 'told'); await p.go(75.5, -7, { near: 1 }); await p.shot('02c-path'); await p.go(71.5, 3.4, { near: 1 }); await p.go(65, 0, { near: 1 });
    await p.use('telescope'); await p.wait(1.2); await p.shot('03-telescope'); await quiet(); heard('Ο Πύργος του Παντογνώστη');
    await p.use('stathis'); await p.shot('03b-stathis'); await quiet(); heard('Εδώ είναι το τηλεγραφείο');
    await p.use('book-words'); await p.wait(.5); ok('the first book is in the bag', await get('!!game.shared.books?.words')); await quiet();
  };
  const square = async () => {
    await p.go(24, 0, { near: 1 }); await p.shot('04-square'); await wants('Μίλα στη γιαγιά', true);
    await p.use('granny'); await p.wait(1.5); await p.shot('05-granny'); await quiet(); heard('Εκεί μένει ο Παντογνώστης'); ok('met', (await mem()).met);
    await wants('Ακολούθησε τη γιαγιά'); await p.go(-3, 1.5, { near: 1 }); await p.wait(2.5); await p.shot('06-pier'); await quiet(); ok('pier', (await mem()).pier);
  };
  const hands = async () => {
    await wants('Σπρώξε την μπάρα, στην είσοδο', true); await push(); await p.shot('07-shut'); await quiet(); heard('Θέλει ένα κέρμα');
    await wants('Ρίξε κέρμα'); await coin(); await quiet(); heard('Τώρα ξεκλείδωσε');
    await wants('πέρνα'); await push(); await p.shot('08-beyond'); ok('he is on the other side', await get(`game.hero.x < ${P}.P.bar.x`)); await quiet(); heard('κλείδωσε ξανά');
    await wants('πορτάκι'); await p.go(-6, 0, { near: 1.5 }); await p.wait(1); await p.shot('09-sand'); await until(`game.mem.hands > 3 || ${P}.talking`, 12); await quiet(); ok('the mind is there', (await mem()).hands === 4);
    for (let i = 0; i < 8 && Object.keys((await mem()).rails ?? {}).length < 4; i++) { const g = await goal(); await (/κέρμα/.test(g) ? coin : push)(); if (!i) { await p.shot('10-rail'); } await quiet(); if (await get(`game.hero.x < ${P}.P.bar.x`)) { await wants('Γύρνα από το μπλε πορτάκι'); await p.go(-9, 2, { near: 1 }); await p.wait(.4); } }
    heard('λέγεται αυτόματο'); await p.shot('11-four');
  };
  const letters = async () => {
    await wants('Μίλα στη γιαγιά, στην είσοδο του μόλου', true); await p.use('granny'); await quiet(); ok('letters', (await mem()).letters); await p.shot('12-letters');
    await wants('τρεις φορές'); await coin(); await p.shot('12b-bar'); await push(); ok('he goes through every time', await get(`game.hero.x < ${P}.P.bar.x`)); await wants('Γύρνα από το μπλε πορτάκι'); await p.go(-9, 2, { near: 1 }); await p.wait(.4); await wants('2 από 3'); await coin(); await p.wait(.5); await p.shot('13-ribbon'); await quiet(); heard('Αυτά που έκανες, με τη σειρά'); ok('ribbon', (await mem()).ribbon);
  };
  const walking = async () => {
    const T = 'turnstile';
    await p.wait(.5); await quiet(); await wants('Στάσου στον κύκλο Κλειδωμένο', true); await to(T, { state: 'locked' }); await p.wait(.6); await wants('Λέξη b: περπάτα τη ράγα b', true); await p.shot('14-walk-b');
    if (wrong) {
      await to(T, { plate: ['locked', 'a'] }, .2); await p.wait(.4); await quiet(); heard('Αυτή η ράγα γράφει a. Η λέξη τώρα θέλει b.');
      await to(T, { state: 'locked' }, .5); await to(T, { plate: ['locked', 'b'] }, .2); await wants('μπες στον κύκλο Ξεκλείδωτο'); await p.shot('w1-half');
      await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1); await read(); await wants('Στάσου στον κύκλο Κλειδωμένο'); ok('he stands by the turnstile', await get('Math.abs(game.hero.x) < 8 && Math.abs(game.hero.z) < 8')); await quiet(); await to(T, { state: 'locked' }); await p.wait(.4);
    }
    await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await p.shot('15-yes'); await quiet(); heard('το αυτόματο δέχεται τη λέξη b'); ok('b', (await mem()).walked === 1);
    await p.wait(.4); await to(T, { state: 'locked' }); await p.wait(.4); await wants('Λέξη a: περπάτα τη ράγα a');
    if (wrong) { await to(T, { plate: ['locked', 'a'] }, .2); await p.go(-7.3, 0, { near: .3 }); await to(T, { state: 'open' }, .5); await p.wait(.4); await quiet(); heard('Κάνε τον γύρο'); await p.shot('w2-across'); await to(T, { state: 'locked' }); await p.wait(.3); }
    if ((await mem()).walked === 1) await rail(T, 'locked', 'a', 'locked'); await p.wait(.5); await p.shot('16-no'); await quiet(); heard('λέγεται κατάσταση');
    await p.wait(.5); await quiet(); heard('Βλέπεις το σημάδι >');  await to(T, { state: 'locked' }); await p.wait(.4); await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await p.shot('17-open'); await wants('Λέξη ba: περπάτα τη ράγα a');
    if (wrong) { await p.wait(3); ok('the ring too early: nothing is lit', await get(`!${P}.F.turnstile.reading.over`)); await wants('ράγα a'); }
    await rail(T, 'open', 'a', 'locked'); await p.wait(.5); await quiet(); heard('Ο διπλός κύκλος λέγεται τελική κατάσταση'); await p.shot('18-ring'); ok('ba', (await mem()).walked === 3);
    await p.wait(.5); await wants('ΝΑΙ'); await to(T, { state: 'locked' }); await p.wait(.3);
    if (wrong) { await rail(T, 'locked', 'a', 'locked'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Η a πήρε ΟΧΙ'); await p.key('KeyX'); await p.wait(.3); }
    await rail(T, 'locked', 'a', 'locked'); await rail(T, 'locked', 'b', 'open'); await rail(T, 'open', 'b', 'open'); await p.shot('19-own'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Το αυτόματο τη δέχεται'); ok('abb', (await mem()).walked === 4);
    await p.wait(.5); await wants('τριών γραμμάτων'); await to(T, { state: 'locked' }); await p.wait(.3); await rail(T, 'locked', 'b', 'open'); await rail(T, 'open', 'b', 'open'); await rail(T, 'open', 'a', 'locked'); await wants('Τέλος λέξης'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('πεπερασμένο αυτόματο'); await p.shot('20-language'); ok('the language', (await mem()).walked === 6);
  };
  const light = async () => {
    await wants('Πήγαινε στον φάρο', true); await p.go(-47, 0, { near: 1 }); await p.wait(1); await p.shot('21-light'); await quiet(); heard('Ο φάρος μόλις που φέγγει'); await to('light', { state: 'low' }); await p.wait(.6); await p.shot('22-low'); await quiet(); heard('Το βέλος a λείπει'); await wants('Πιάσε το βέλος a', true);
    if (wrong) {
      await p.use('up'); await p.wait(1.5); await quiet(); heard('Η ερώτηση πήγε στον πύργο');
      await carry('light', 'low', 'a', 'off'); await wants('Δυνάμωσε'); await p.use('up'); await p.wait(1.8); await p.shot('w3-dark'); await quiet(); heard('έσβησε'); await wants('Σήκωσε το βέλος a');
      await carry('light', 'low', 'a', 'low'); await p.use('up'); await p.wait(1.8); await quiet(); heard('Τράβα άλλη μία'); await p.use('up'); await p.wait(1.8); await quiet(); heard('έμεινε ίδιο'); await wants('Σήκωσε το βέλος a');
      await use('light-low-a', 'light'); await p.wait(.4); await p.shot('w4-held'); await wants('Πήγαινε το βέλος a'); await p.key('KeyQ'); await p.wait(.3); await wants('Πιάσε το βέλος a');
    } else { await use('light-low-a', 'light'); await p.wait(.5); await p.shot('23-held'); await wants('Πήγαινε το βέλος a'); await p.key('KeyQ'); await p.wait(.4); }
    await carry('light', 'low', 'a', 'high'); await p.shot('24-laid'); await wants('Τράβα τον μοχλό'); await p.use('up'); await p.wait(.7); await p.shot('24b-pull'); await p.wait(2.8); await p.shot('25-shines'); await p.wait(3); await p.shot('26-boats'); await until('game.mem.lamp', 20); await quiet(); heard('Οι βάρκες γυρίζουν'); await p.wait(.5); await p.shot('27-after');
  };
  const F = 'tolls', RIGHT = [['locked', 'a', 'alarm'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open'], ['alarm', 'a', 'alarm'], ['alarm', 'b', 'alarm']];
  const pull = async () => { await p.use('lever'); await p.wait(1); await until(`!${P}.testing || !${P}.talking && false`, 1).catch(() => {}); for (let i = 0; i < 40 && await get(`${P}.testing`); i++) { await read(); await p.wait(.4); } await p.wait(.4); await read(); };
  const tolls = async () => {
    if (way !== 'fast') await wants('Πήγαινε στα διόδια', true); await p.go(8, -30, { near: 1 }); await p.wait(.5); await p.shot('28-tolls'); await p.go(7, -38, { near: 1 }).catch(() => {}); await p.wait(1); await quiet(); heard('δεν σταματάει ποτέ'); ok('the wish', (await mem()).wish);
    await to(F, { state: 'open' }); await p.wait(.5); await quiet(); heard('Άρα τρεις κύκλοι'); await p.shot('29-floor'); await wants('0 από 6');
    if (wrong) { await p.use('lever'); await p.wait(.8); await quiet(); await carry(F, 'locked', 'a', 'locked'); await quiet(); heard('Αν αλλάξεις γνώμη'); await p.use('lever'); await p.wait(.6); await quiet(); heard('Λείπουν ακόμα βέλη');
      await use('tolls-locked-b', 'tolls'); await p.wait(.3); await p.travel('k25'); await p.wait(.5); await p.travel('k25/coast'); await p.wait(.5); await quiet();
      ok('he left with an arrow in his beak: it is back in its socket, the other one lies there', await get(`!${P}.F.tolls.held && ${P}.F.tolls.missing.length === 5`)); await p.go(6, -36, { near: 1 }); await wants('1 από 6');
      await p.key('Escape'); await p.wait(.4); await get('(game.again(), 1)'); await p.wait(2); ok('from the beginning: only this machine is empty again', await get(`${P}.F.tolls.missing.length === 6 && game.mem.lamp && ${P}.area === 'tolls'`)); await wants('0 από 6'); await carry(F, 'locked', 'a', 'locked'); await quiet(); }
    for (const [q, l, r] of RIGHT) { if (wrong && q === 'locked' && l === 'a') continue; await carry(F, q, l, r); await quiet(); }
    await p.shot('30-six'); await wants('Βάλε το >'); await use(`tolls-${way === 'fast' ? 'locked' : wrong ? 'open' : 'locked'}-start`, 'tolls'); await p.wait(.4); await quiet(); heard('ως εδώ έγιναν όλα σωστά'); await wants('Κάνε διπλούς'); await use('tolls-open-final', 'tolls'); await p.wait(.4); await wants('Κι άλλον διπλό');
    if (wrong) {
      await pull(); heard('Έσπρωξα χωρίς κέρμα'); await wants('Βγάλε το >'); await p.shot('w5-start'); await use('tolls-open-start', 'tolls'); await p.wait(.4); await use('tolls-locked-start', 'tolls'); await p.wait(.4);
      await pull(); heard('Δεν έκανα τίποτα ακόμα');
      ok('two failures: grandma knows a lantern', await get(`!!${P}.help`)); await quiet(); await wants('φανάρι'); await p.shot('w6-help'); await p.go(13, -15, { near: 1 }); await p.wait(1); await p.shot('w7-lantern'); await wants('Πιάσε το βέλος a'); await carry('lantern-0', 'on', 'a', 'off'); await p.use('switch-0'); await p.wait(1.4); await quiet(); heard('έσβησε'); await wants('Σήκωσε'); await carry('lantern-0', 'on', 'a', 'on'); await p.use('switch-0'); await p.wait(1.4); await quiet(); heard('ένα βέλος για κάθε γράμμα'); await wants('Γύρνα στα διόδια');
      await p.go(7, -36, { near: 1 }); await p.wait(.5);
      await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1); await quiet(); ok('his arrows are where he left them', await get(`${P}.F.tolls.missing.length === 0 && ${P}.F.tolls.start === 'locked'`)); await use('tolls-locked-final', 'tolls'); await p.wait(.4);
      await pull(); heard('Έσπρωξα χωρίς κέρμα, και άναψε το ΝΑΙ'); await wants('Σήκωσε το βέλος a του Κλειδωμένου'); await p.shot('w8-blame'); await carry(F, 'locked', 'a', 'alarm');
      for (const [q, l, bad, text] of [['alarm', 'b', 'open', 'μετά σταμάτησε'], ['open', 'a', 'open', 'πέρασα δύο φορές'], ['open', 'b', 'locked', 'Έριξα δύο κέρματα'], ['locked', 'b', 'locked', 'δεν ξεκλείδωσε']]) { await carry(F, q, l, bad); await pull(); heard(text); await quiet(); await carry(F, q, l, RIGHT.find(m => m[0] === q && m[1] === l)[2]); }
    } else { await use('tolls-locked-final', 'tolls'); await p.wait(.4); }
    await wants('μοχλό της δοκιμής', true); await p.use('lever'); await p.wait(4); await p.shot('31-trial'); for (let i = 0; i < 40 && await get(`${P}.testing`); i++) { await read(); await p.wait(.4); } heard('Άρα δουλεύει σωστά'); await p.wait(3); await p.shot('32-bridge'); await until('game.mem.bridge', 20); await quiet(); heard('παγίδα'); await p.wait(.5); await p.shot('33-down');
  };
  const sheet = async () => {
    ok('the machine lies there whole', await get(`${P}.F.tolls.missing.length === 0`), await get(`${P}.F.tolls.text() + JSON.stringify(game.mem)`));
    await wants('Πάρε το χαρτί', true); await p.use('fani'); await p.wait(.5); await quiet(); heard('έπεσε στην εξέταση του Ιουνίου'); await until(`!!${P}.paper`, 15); await p.wait(1.5); await p.shot('34-sheet');
    let shots = 0;
    for (let i = 0; i < 90 && !(await mem()).sheet; i++) {
      const ask = await get(`document.querySelector('.exam-sheet')?.dataset.ask ?? null`), g = await goal();
      if (p.phone) {   /* a finger answers on the sheet itself */
        const [n, circles] = await get(`[document.querySelectorAll('.exam-sheet .now button').length, [...document.querySelectorAll('.exam-sheet .dw-can')].map(e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })]`);
        if (ask === 'circle' && circles.length) { if (!(shots % 3)) await p.shot(`35-circle-${i}`); await p.click(circles[/αρχικ/.test(g ?? '') ? 0 : shots % 2]); shots++; }
        else if (ask && n) { if (n > 1 && shots < 9) await p.shot(`36-letter-${i}`); await p.click(`.exam-sheet .now button:nth-of-type(${n > 1 ? 1 + shots++ % n : 1})`); }
      }
      else if (/αρχική/.test(g ?? '')) { await p.shot('35-start'); await to(F, { state: 'locked' }); await p.wait(.7); await p.act(); }
      else if (/τελικ/.test(g ?? '')) { const n = await get(`document.querySelectorAll('.exam-sheet .final').length`); await to(F, { state: shots++ % 2 ? 'locked' : 'open' }); await p.wait(.7); await p.act(); }
      else if (/ράγα/.test(g ?? '')) { for (const k of [['open', 'b'], ['locked', 'a'], ['alarm', 'a']]) { const was = await goal(); await to(F, { plate: k }, .2); await p.wait(.8); if (await goal() !== was) break; } if (shots++ < 8) await p.shot(`36-rail-${i}`); }
      else await p.act();
      await p.wait(.6);
    }
    ok('the sheet is written', (await mem()).sheet); await p.shot('37-written'); await quiet(); await wants('Πέρνα τη γέφυρα'); await p.go(6, -56, { near: 1.5 }); await p.wait(1); await p.shot('38-across');
  };

  /** From the start screen: the yard, grandma's bag, the class, his chair, the lecture. */
  const title = async () => {
    await p.begin(); await p.shot('00-yard'); await wants('γιαγιά', true); await p.use('granny'); await read();
    if (!await get('!!game.mem.pack')) { await p.use('granny'); await read(); }
    ok('he has the bag', await get('!!game.mem.pack')); await wants('Κ25', true); await p.use('k25'); await p.wait(1.2); ok('the class', (await p.state()).place === 'k25'); await p.shot('00b-class'); await read();
    await wants('Κάθισε', true); await p.use('chair'); await p.wait(1); await p.shot('00c-seated'); await read(); heard('Υπάρχει μηχανή που απαντάει σωστά'); await p.wait(4); await p.shot('00d-lids'); await until(`game.name === 'k25/coast'`, 90); ok('he fell asleep, and it is the coast', (await p.state()).place === 'k25/coast');
  };
  /** And back again: who has been found sits in the class. */
  const back = async () => {
    if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); ok('the menu says «Ξύπνα»', await get(`document.querySelector('[data-room=leave]').textContent.includes('Ξύπνα')`)); await p.shot('38-menu'); await p.click('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); await p.wait(2.5);
    ok('he is in the class', (await p.state()).place === 'k25'); await p.shot('39-class'); console.log(await p.state()); await read(); await p.walk(0, 1, .5); await p.wait(.5); await p.shot('40-class-up'); await p.use('chair'); await until(`game.name === 'k25/coast'`, 40); await p.wait(2); ok('he sat down again, and is where he was', (await p.state()).place === 'k25/coast'); await p.shot('41-again');
  };
  /** --breaks: at every station he goes out by the menu, closes the page, and starts the place again. What he did stays, and there is always a goal. */
  const breaks = async name => {
    const kept = await mem(), g = await goal(), same = async what => { const m = await mem(), lost = Object.keys(kept).filter(k => k !== 'at' && JSON.stringify(m[k]) !== JSON.stringify(kept[k])); ok(`${name}: ${what} keeps everything`, !lost.length, lost.join(' ')); };
    const menu = async what => { if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); await p.click(what); await p.wait(2.5); };
    const now = async what => { const at = await p.state(), t = at.goal?.text; ok(`${name}: a goal after ${what}`, !!t, t); console.log(`  ${what}: ${g} → ${t}, at ${at.x?.toFixed?.(1) ?? ''} ${at.z?.toFixed?.(1) ?? ''}`); await p.shot(`x-${name}-${what}`); };
    await menu('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); ok(`${name}: out by the menu`, (await p.state()).place === 'k25'); await p.travel('k25/coast'); await p.wait(1.5); await same('leaving'); await now('leave');
    await p.reload(); await p.travel('k25/coast'); await p.wait(1.5); await same('a reload'); await now('reload');
    await menu('[data-room=again]'); await now('again'); await quiet();
  };

  const parts = { title: [title], start: [balcony, square, hands, letters, walking], walk: [walking], light: [light], tolls: [tolls], sheet: [sheet, back] }, order = ['title', 'start', 'walk', 'light', 'tolls', 'sheet'];
  for (const name of order.slice(order.indexOf(from))) if (!(name === 'walk' && order.indexOf(from) < 2)) for (const part of parts[name]) { if ('breaks' in p.options && !['title', 'balcony', 'back'].includes(part.name)) await breaks(part.name); console.log(`\n--- ${part.name}`); await part(); }
  console.log(JSON.stringify(await mem()));
};

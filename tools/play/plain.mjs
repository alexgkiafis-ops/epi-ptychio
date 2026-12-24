/* Plays the plain (docs/places/plain.md, 6) from the bridge to the train. Three ways, as coast.mjs:
     tools/turn.sh node tools/play.mjs tools/play/plain.mjs /tmp/plain [--way=intended|mistakes|fast] [--from=start|signal|board|lena|switch|back|marina|silo|pump|crate|tasos|train] [--to=…] [--phone] [--limit=900]
   intended   every step, every line read
   mistakes   the wrong plate, one round only, the loop round the b alone, seven wrong expressions, wrong second rings, a floor half turned, the wrong
              ribbons and i at the box, a wrong piece in every question of a sheet, a sheet left in the middle, and a reload in between
   fast       straight to the switch and the train
   --from     begins with what is remembered by then. --to: stops before that part */
import { july, proof, SEP25_1B } from '../../src/courses/k25/plain/papers.js';
import { SEP19_1B } from '../../src/courses/k25/sheets/pumping.js';

export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from ?? (way === 'fast' ? 'switch' : 'start'), P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  const said = [], read = async () => { const l = (await p.read()).map(o => o.text); said.push(...l); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-4).join(' | '));
  const wants = async part => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); };
  const until = (code, secs = 25) => p.until(code, secs), quiet = async () => { for (let i = 0; i < 12; i++) { await read(); await p.wait(.35); if (!await get(`${P}.talking || ${P}.busy`)) return; } };
  const pt = async id => { const w = await get(`${P}.P['${id}']`); return /^granny|^tasos/.test(id) ? { x: w.x + 1.6, z: w.z + 1.2 } : w; }, rail = (id, o) => get(`${P}.R['${id}'].where(${JSON.stringify(o)})`), disc = (id, o) => get(`${P}.F['${id}'].where(${JSON.stringify(o)})`);
  const far = async w => { for (let i = 0; i < 12; i++) { const h = await get('({ x: game.hero.x, z: game.hero.z })'), d = Math.hypot(w.x - h.x, w.z - h.z); if (d < 24) return; await p.go(h.x + (w.x - h.x) * 18 / d, h.z + (w.z - h.z) * 18 / d, { near: 3 }); } };   /* the plain is too wide for one look */
  const go = async (w, near = .4) => { await far(w); await p.go(w.x, w.z, { near }); }, use = async id => { const s = await get(`(s => s && { x: s.who?.x ?? s.x, z: s.who?.z ?? s.z })(game.place.spots.find(s => s.id === '${id}'))`); if (s) await far(s); await p.use(id); }, on = async (id, o, near = .45) => { const w = await disc(id, o); if (!w) return void ok(`${id} ${JSON.stringify(o)} is somewhere`, false); p.still = true; await go(w, near); p.still = false; };
  const arrow = async (id, q, l, r) => { await on(id, { plate: [q, l] }, .25); await on(id, { state: r }, .6); await p.wait(.2); };
  /** The word from the >, along the arrows of the machine. */
  const walk = async (id, w, shot) => { const m = await get(`(m => ({ start: m.start, moves: m.moves }))(${P}.F['${id}'].machine)`); let q = m.start; await on(id, { state: q }); await p.wait(.5); for (const [i, l] of [...w].entries()) { const to = m.moves.find(([a, k]) => a === q && k === l)[2]; await arrow(id, q, l, to); q = to; if (shot && !i) await p.shot(shot); } await p.wait(.7); };
  /** The cart, and then every point of the way. */
  const cart = async id => { p.still = await get(`${P}.area === 'station' && game.hero.z < 1`); await go(await rail(id, { start: true }), .5); p.still = false; await p.wait(.3); await p.act(); await p.wait(.5); ok(`has the cart of ${id}`, await get(`!!${P}.R['${id}'].pulling`)); };
  const way_ = async (id, points) => { p.still = true; for (const o of points) { const s = o.again && await rail(id, { start: true }), w = o.again ? { x: s.x + 3, z: s.z } : await rail(id, o); ok(`${id} ${JSON.stringify(o)} is somewhere`, !!w); if (w) await go(w, .3); } p.still = false; await p.wait(.6); };
  /** Along the road, past its lanterns: 2 to 5 to the switch, 6 to 9 to the silo. */
  const trip = async (from, to) => { for (let i = from; i <= to; i++) { const l = await get(`${P}.P.lanterns[${i}]`); await go({ x: l.x + (i > 5 ? 1.6 : 0), z: l.z + (i > 5 ? 0 : 1.2) }, 1.2); } };
  /** A sheet, from the first E to the last. With mistakes: a wrong piece first, wherever there is one, and once it is left and taken again. */
  const fill = async (sheet, id, done) => {
    const put = new Set(), bad = new Set(); let left = !wrong, shots = 0, n = 0;
    for (; n < 160 && !await get(done); n++) {
      const [ask, q, ids, late] = await get(`(e => e ? [e.dataset.ask ?? null, e.innerText, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => b.dataset.do.slice(6)), !!e.querySelector('[data-do=later]')] : [null, '', [], false])(document.querySelector('.exam-sheet'))`);
      if (!q) { if (n > 4 && !await get(`${P}.busy || ${P}.talking`) ) await use(id === 'proof' ? 'blackboard' : id); await quiet(); await p.wait(.4); continue; }
      let pick = null;
      if (ask === 'gap' && ids.length) { const plain = t => t.replace(/[^Ͱ-Ͽἀ-῿]/g, ''), g = sheet.parts.flatMap(x => Object.values(x.gaps ?? {})).find(x => plain(q).includes(plain(x.ask)) && x.choices.length >= ids.length), no = g?.choices.findIndex(c => !c.ok); if (g) { pick = `${g.choices.findIndex(c => c.ok)}`; if (wrong && !bad.has(g) && ids.includes(`${no}`)) { bad.add(g); pick = `${no}`; } } }
      if (ask === 'order' && ids.length) { const part = sheet.parts.find(x => x.ask === 'order' && x.steps.some(t => ids.includes(t.id))); pick = part?.steps.find(t => ids.includes(t.id))?.id; if (wrong && !bad.has(part) && part?.steps.filter(t => ids.includes(t.id)).length === 1 && part.wrong?.some(t => ids.includes(t.id))) { bad.add(part); pick = part.wrong.find(t => ids.includes(t.id)).id; } }
      if (pick !== null && late && !left && put.size > 1) { left = true; ok(`${id}: kept before he leaves`, await get(`!!game.mem.drafts?.['${id}']?.kept`)); await p.wait(.6); await p.key('KeyQ'); await p.wait(1.5); await quiet(); ok(`${id}: he is out, and the draft is kept`, await get(`!${P}.paper && !!game.mem.drafts?.['${id}']?.kept`)); await p.reload(); await p.begin(); await p.travel('k25/plain'); await p.wait(1); continue; }
      if (pick) { if (!put.has(ask)) await p.shot(`s-${id}-${++shots}-${ask}`); put.add(ask).add(pick); await p.click(`.exam-sheet [data-do="piece:${pick}"]`); }
      else { const tap = p.phone && await get(`['.lines li.bad[data-do]', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`); if (tap) await p.click(`.exam-sheet ${tap}`); else await p.key('KeyE'); }
      await p.wait(.55);
    }
    ok(`${id}: the sheet is written`, await get(done), `${n} rounds, asks ${await get(`document.querySelector('.exam-sheet')?.innerText.slice(0, 200) ?? 'nothing'`)}`); await quiet();
  };
  const PRE = { start: {}, road: { met: true, sheets: { lena: true }, at: { n: 1, text: 'station' } }, signal: { met: true, lena: 1, yard: 8, tolls: true, heard1: true }, board: { met: true, lena: 2, yard: 8, signal: true }, lena: { met: true, lena: 2, yard: 8, signal: true, wish: true, sent: true, board: { n: 1, text: 'b*a*' } }, switch: { met: true, sheets: { lena: true } }, marina: { met: true, sheets: { lena: true }, marina: 2, passed: true, complement: true, heard2: true, heard3: true, rewalk: true, switch: true, at: { n: 1, text: 'switch' } }, tasos: { met: true, sheets: { lena: true, marina: true }, tasos: 2, sacks: 4, pumped: 3, heard4: true, crate: 3, heard5: true, proof: true, at: { n: 1, text: 'silo' } }, train: { met: true, sheets: { lena: true, marina: true, tasos: true }, at: { n: 1, text: 'silo' } }, back: { met: true, sheets: { lena: true }, marina: 1, passed: true, complement: true, at: { n: 1, text: 'switch' } }, silo: { met: true, sheets: { lena: true, marina: true }, switch: true, at: { n: 1, text: 'switch' } }, pump: { met: true, sheets: { lena: true, marina: true }, tasos: 1, sacks: 4, at: { n: 1, text: 'silo' } }, crate: { met: true, sheets: { lena: true, marina: true }, tasos: 1, sacks: 4, pumped: 3, heard4: true, at: { n: 1, text: 'silo' } } };
  await p.begin();
  const m0 = way === 'fast' ? {} : PRE[from], place = { signal: 'station', board: 'station', back: 'switch', silo: 'silo', pump: 'silo', crate: 'silo', switch: 'road', lena: 'station', marina: 'switch', tasos: 'silo', train: 'silo' }[from];
  await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/plain'] ??= {}, ${JSON.stringify(m0)}); save.keep(); })()`);
  await p.travel('k25/plain'); await p.wait(1);

  const parts = {
    start: async () => {
      await p.shot('01-arrive'); await wants('Πήγαινε στον σταθμό');
      await use('telescope'); await p.wait(1.2); await p.shot('02-telescope'); await quiet(); heard('Το σιλό, όπου φυλάνε το σιτάρι');
      await go(await pt('grannyDoor'), 2.5); await p.wait(1); await quiet(); heard('Αρχίζουμε από τον σταθμό'); await p.shot('03-station');
      await wants('Μίλα στη Λένα'); await use('lena'); await quiet(); heard('φτιάχνουμε τρένα'); await wants('Πιάσε το βαγονέτο');
      await cart('one'); await p.shot('04-cart'); await wants('το βαγονέτο σε ακολουθεί'); await way_('one', [{ path: [0] }, { path: [1] }, { end: true }]); await p.shot('05-ab'); await quiet(); heard('άρα έφτιαξες τη λέξη ab'); ok('line 1', (await mem()).yard === 1);
      await wants('δεύτερη γραμμή'); await cart('two'); await way_('two', [{ path: [1] }, { end: true }]); await quiet(); heard('λέγεται ένωση');
      await wants('χωρίς να κάνεις γύρο'); await cart('three');
      if (wrong) { await way_('three', [{ path: [0] }, { end: true }]); await quiet(); heard('Έκανες γύρο'); await cart('three'); }
      await way_('three', [{ path: [], part: 'past' }, { end: true }]); await quiet(); heard('τη γράφουμε ε');
      await wants('δύο φορές'); await cart('three');
      if (wrong) { await way_('three', [{ path: [0] }, { end: true }]); await quiet(); heard('Έκανες έναν γύρο'); await cart('three'); }
      await way_('three', [{ path: [0] }, { path: [], part: 'back' }, { again: true }, { path: [0] }, { end: true }]); await p.shot('06-aa'); await quiet(); heard('Το αστέρι'); ok('line 3', (await mem()).yard === 4);
      const B = [{ path: [0, 0] }], BA = [{ path: [0, 1, 0] }, { path: [0, 1, 1] }], back = [{ path: [], part: 'back' }, { again: true }], end = [{ end: true }], past = [{ path: [], part: 'past' }];
      await cart('four'); await p.wait(.5); await quiet(); heard('κανονική έκφραση'); heard('γλώσσα των διοδίων'); await wants('Λέξη bba'); await p.shot('07-four');
      await way_('four', [...B, ...back, ...BA, ...end]); await p.shot('08-bba'); await quiet(); ok('bba', (await mem()).yard === 5);
      await cart('four'); await way_('four', [...BA, ...back, ...B, ...end]); await quiet(); ok('bab', (await mem()).yard === 6);
      await cart('four'); await way_('four', [...past, ...end]); await quiet(); ok('ε', (await mem()).yard === 7);
      await cart('four'); await way_('four', B); await wants('Γύρνα πίσω'); await quiet(); await way_('four', [{ start: true }, BA[0]]); await p.wait(.5); await quiet(); if ((await mem()).yard === 7) { await way_('four', [...past, ...end]); await quiet(); } heard('δεν ανήκει στη γλώσσα'); ok('ab', (await mem()).yard === 8);
    },
    signal: async () => {
      await wants('κόκκινο σήμα'); await use('lena'); await quiet(); heard('τρένα από ζευγάρια'); await wants('Βάλε τον γύρο'); await p.shot('10-signal');
      const lay = async at => { await go(await rail('signal', { socket: true }), .4); await p.act(); await p.wait(.4); ok('holds the loop', await get(`!!${P}.R.signal.held`)); await go(await rail('signal', { close: at }), .4); await p.act(); await p.wait(.6); ok('it lies', !await get(`${P}.R.signal.missing`)); };
      if (wrong) { await use('signal-lever'); await quiet(); await lay(1); await use('signal-lever'); await p.wait(4); await p.shot('w-abb'); await quiet(); heard('Δεν είναι ζευγάρια'); await wants('Σήκωσε τον γύρο'); }
      await lay(0); await wants('Τράβα τον μοχλό'); await use('signal-lever'); await p.wait(3); await p.shot('11-abab'); await until('game.mem.signal'); await quiet(); heard('επαναλαμβάνεται όλο το ab');
    },
    board: async () => {
      await wants('πίνακα αναχωρήσεων'); await use('lena'); await quiet(); heard('καμία λέξη δεν περιέχει το ab'); ok('wish', (await mem()).wish);
      await wants('Γράψε στον πίνακα'); await go(await pt('desk'), .5); await p.wait(.5); await p.shot('12-tiles');
      const K = { a: 1, b: 2, '∪': 3, '*': 4, '(': 5, ')': 6, ε: 7 }, type = async t => { await go(await pt('desk'), .5); await p.wait(.3); await p.key('KeyC'); for (const c of t.replace(/ /g, '')) await p.key(`Digit${K[c]}`); await p.wait(.4); ok(`wrote ${t}`, await get(`${P}.text`) === t.replace(/ /g, '')); }, pull = async () => { await use('board-lever'); await p.wait(.6); };
      if (wrong) {
        await type('a∪'); await pull(); await wants('∪'); await p.shot('w-half');
        for (const [t, part] of [['a*b*', 'πίσω από το σιτάρι'], ['b*a', 'άδειο τρένο'], ['(ba)*', 'μόνο του'], ['b*∪a*', 'ένα b και μετά ένα a']]) { await type(t); await pull(); await until(`!${P}.busy || ${P}.talking`); await p.shot(`w-${t.length}${t[0] === '(' ? 'p' : t[0]}`); await quiet(); heard(part); await wants('κάνει λάθος στη λέξη'); }
        heard('Μόνο άλλα a'); await p.reload(); await p.begin(); await p.travel('k25/plain'); await p.wait(1); ok('the board remembers', await get(`${P}.text`) === 'b*∪a*');
      }
      await type('b*a*'); await p.shot('13-written'); await wants('ράβα τον μοχλό'); await pull(); await until('game.mem.sent', 40); await quiet(); heard('πρώτα όσα b θέλεις'); await p.shot('14-sent');
      await wants('Πάρε το χαρτί από τη Λένα');
    },
    lena: async () => { await wants('Πάρε το χαρτί από τη Λένα'); await use('lena'); await quiet(); await fill(july('b*a*'), 'lena', '!!game.mem.sheets?.lena'); await p.shot('15-lena'); await wants('σταματημένο τρένο'); },
    switch: async () => {
      await wants(way === 'fast' ? 'σταθμό' : 'Ακολούθησε τις ράγες'); if (await get('game.hero.x > 0')) { await go({ x: 40, z: 15 }, 2); await go({ x: 32, z: 11 }, 1.5); await trip(2, 5); } await p.shot('19-train'); await go({ x: -49.5, z: 11.5 }, 1.5); await p.wait(1); await wants('Μίλα στη Μαρίνα'); await use('marina'); await quiet(); heard('αρχίζουν με δύο επιβατικά'); await wants('λέξη bba'); await p.shot('20-switch');
      if (way !== 'fast') { await walk('mountain', 'bba', '21-bba'); await quiet(); ok('passed', (await mem()).passed); await wants('διπλούς κύκλους'); }
      const ring = async q => { await on('silo2', { state: q }, .4); await p.wait(.3); await quiet(); await p.act(); await p.wait(.4); }, pull = async () => { await use('switch-lever'); await p.wait(1); await until(`!${P}.busy || ${P}.talking`, 40); await quiet(); };
      if (way === 'fast') await get(`game.mem.passed = true`);
      if (wrong) { await pull(); heard('Κανένας κύκλος δεν είναι διπλός'); await ring('q0'); await ring('q1'); await pull(); heard('δεν αρχίζει με δύο επιβατικά. Έπρεπε'); await wants('την Παγίδα'); await ring('q2'); await ring('trap'); await pull(); heard('Το σιλό έπρεπε να πει ΟΧΙ'); await wants('Βγάλε τον διπλό'); await ring('q2'); }
      else for (const q of ['q0', 'q1', 'trap']) await ring(q);
      await p.shot('22-rings'); await pull(); ok('complement', (await mem()).complement); heard('λέγονται συμπλήρωμα');
    },
    back: async () => {
      await wants('τρίτο δάπεδο'); await use('marina'); await quiet(); heard('από το τέλος προς την αρχή'); await wants('0 από 2'); await p.shot('23-back');
      const turn = async (q, r) => { await on('back', { plate: [q, 'b', r] }, .4); await p.wait(.3); await quiet(); await p.act(); await p.wait(.6); }, centre = async q => { await on('back', { state: q }, .4); await p.wait(.3); await quiet(); await p.act(); await p.wait(.4); }, pull = async () => { await use('switch-lever'); await p.wait(1); await until(`!${P}.busy || ${P}.talking`, 40); await quiet(); };
      await turn('q0', 'q1'); await quiet(); if (wrong) await pull(); await turn('q1', 'q2'); await quiet(); heard('Παγίδα'); ok('two are turned', await get(`${P}.F.back.turned.length`) === 2);
      await wants('Βάλε το >'); if (wrong) { await pull(); heard('Από το q_0 δεν φεύγει κανένα βέλος'); } await centre('q2'); await wants('Κάνε διπλό'); if (!wrong) await centre('q2'); await centre('q0');
      if (wrong) { await pull(); heard('δεν έχει βαγόνια'); await centre('q2'); } await p.shot('24-turned'); ok('it is right', await get(`JSON.stringify(${P}.F.back.finals)`) === '["q0"]');
      await wants('abb'); await arrowsBack(); await quiet(); heard('μη ντετερμινιστικό'); await wants('Τράβα τον μοχλό'); await pull(); ok('switch', (await mem()).switch); heard('Άρα και η γλώσσα'); await p.shot('25-done'); await wants('Πάρε το χαρτί από τη Μαρίνα');
    },
    marina: async () => { await wants('Πάρε το χαρτί από τη Μαρίνα'); await use('marina'); await quiet(); await fill(SEP25_1B, 'marina', '!!game.mem.sheets?.marina'); await p.wait(1.6); await p.shot('26-train-comes'); await p.wait(3.4); await p.shot('26b-stop'); await until(`!${P}.busy`, 30); await quiet(); },
    silo: async () => {
      if (await get('game.hero.z > -10')) await trip(6, 9);
      await go(await pt('grannySilo'), 2); await wants('Τάσο'); await use('tasos'); await quiet(); heard('μου λείπει σιτάρι'); await wants('aabb'); await p.shot('30-silo');
      await walk('silo', 'aabb'); await quiet(); heard('Αυτό είναι σωστό'); await walk('silo', 'aaabb', '31-aaabb'); await quiet(); heard('βγήκαν δύο, και το αυτόματο λέει ΝΑΙ'); await wants('περιστερώνα');
      await use('dovecote'); await p.wait(3); await p.shot('32-doves'); await quiet(); await until('game.mem.sacks > 2'); heard('αρχή του περιστερώνα');
      await p.wait(.5); await walk('silo', 'aaabba'); await p.shot('33-chalk'); await quiet(); heard('στέκεσαι εφτά φορές'); ok('six', (await mem()).sacks === 4);
    },
    pump: async () => { await wants('aaabb'); for (const [w, part] of [['aaabb', 'Εδώ x = aa'], ['aaaabb', 'δύο φορές'], ['aabb', 'ή καμία']]) { await walk('silo', w, `34-${w}`); await quiet(); heard(part); } ok('pumped', (await mem()).pumped === 3); await go({ x: -70, z: -43.6 }, 1); await p.wait(.6); await quiet(); heard('Θεώρημα Άντλησης'); },
    crate: async () => {
      await wants('κιβώτιο'); await use('crate'); await quiet(); await wants('Διάλεξε λέξη'); await p.shot('35-crate');
      if (wrong) { await p.key('Digit1'); await quiet(); heard('τουλάχιστον οχτώ'); await p.key('Digit3'); await quiet(); heard('δεν ανήκει στη γλώσσα'); }
      await p.key('Digit2'); await quiet(); heard('Το y έχει μόνο a'); await wants('πόσες φορές'); await p.shot('36-cut');
      if (wrong) { await p.key('Digit2'); await p.wait(3); await quiet(); heard('Με i = 1'); }
      await p.key('Digit3'); await p.wait(3.5); await p.shot('37-out'); await quiet(); ok('beaten', (await mem()).crate === 3); heard('δεν γίνεται'); await wants('μαυροπίνακα'); await go(await pt('blackboard'), .6); await p.wait(.5); await quiet(); heard('Δεν είναι κανονική');
      await use('blackboard'); await p.wait(1); await quiet(); await p.wait(1); await p.shot('38-proof'); ok('the blackboard is open', await get(`!!${P}.paper`)); await fill(proof(2), 'proof', '!!game.mem.proof'); await wants('Πάρε το χαρτί από τον Τάσο');
    },
    tasos: async () => { await wants('Πάρε το χαρτί από τον Τάσο'); await use('tasos'); await quiet(); await fill(SEP19_1B, 'tasos', '!!game.mem.sheets?.tasos'); await p.wait(2); await p.shot('39-mills'); await until(`!${P}.busy`, 20); await quiet(); },
    train: async () => { await go({ x: -74, z: -20 }, 2); await go({ x: -76, z: 0 }, 2); await p.shot('40-stop'); await use('train'); await p.wait(3); await p.shot('41-goes'); await p.wait(4); await p.shot('41b-far'); ok('it left', await get('!!game.mem.gone')); await p.wait(20); await p.shot('42-mountain'); const w = await p.state(); ok('he is at the Mountain', w.place === 'k25/mountain', w.place); }
  };
  /** What nobody has to do: every lantern of the road once with a wrong answer and once with the right one, the four books, the mill, the clock, the edges, and the
      point where one appears again from each station. Only with --from=road. */
  if (from === 'road') {
    const lampsOnly = p.options.lamps?.split(',').map(Number);
    const at = await get(`${P}.P.lanterns.map(l => ({ x: l.x, z: l.z }))`);
    if (!lampsOnly) for (const id of ['clock', 'mill']) { await use(id); await quiet(); }
    if (!lampsOnly) heard('Το κλειδί του μύλου');
    if (!lampsOnly) for (const id of ['expressions', 'guessing', 'closure', 'pumping']) { await use(`book-${id}`); await p.wait(.8); if (id === 'expressions') await p.shot('b-book'); for (let i = 0; i < 8 && !await get(`(await import('/src/ui/books.js')).hasBook(game, '${id}')`).catch(() => true); i++) await p.key('KeyE'); await quiet(); if ((await p.state()).mode === 'menu') await p.key('Escape'); await p.wait(.3); }
    for (const [i] of at.entries()) {
      if (lampsOnly && !lampsOnly.includes(i)) continue;
      for (let n = 0; n < 6 && !(await mem()).road?.[i]; n++) {
        await p.warp(at[i].x + (i > 9 ? 1.1 : 0), at[i].z + (i > 9 ? 0 : i > 5 ? .9 : 1.1), 180); await p.use(`lantern-${i}`); await p.wait(.5);
        let out = await p.read(); for (let k = 0; k < 4 && !out.ask; k++) { await p.wait(.4); out = await p.read(); }
        if (!n) { await p.wait(.6); await p.shot(`l-${`${i}`.padStart(2, '0')}`); }
        if (!out.ask) { ok(`lantern ${i} asks`, false); break; }
        const q = await get(`${P}.exercise`); console.log(`    ${i} ${q.skill}: ${q.ask} | ${q.answers.join(' / ')} | ${q.best}`);
        await p.choose(n ? q.answers.indexOf(q.best) + 1 : q.answers.findIndex(a => a !== q.best) + 1); await quiet();
      }
      ok(`lantern ${i} burns`, (await mem()).road?.[i]);
    }
    if (lampsOnly) return;
    await p.warp(20, 57, 0); await p.walk(0, 1, 3); await p.wait(1); await quiet(); heard('Εδώ είναι το κανάλι');
    for (const [a, lena] of [['station'], ['road'], ['switch'], ['silo']]) { await get(`(async () => { game.mem.at = { n: 99, text: '${a}' }; game.keep(); })()`); await p.reload(); await p.begin(); await p.travel('k25/plain'); await p.wait(1); await p.shot(`at-${a}`); }
    return;
  }
  /** abb on the turned floor: once round the q_2, then b and b. */
  async function arrowsBack() { await on('back', { state: 'q2' }); await p.wait(.5); await on('back', { plate: ['q2', 'a'] }, .3); await on('back', { state: 'q2' }, .5); await p.wait(.4); await on('back', { plate: ['q2', 'b', 'q1'] }, .3); await on('back', { state: 'q1' }, .6); await p.wait(.4); await on('back', { plate: ['q1', 'b', 'q0'] }, .3); await p.shot('24b-lights'); await on('back', { state: 'q0' }, .6); await p.wait(.8); }
  let open = false;
  for (const [id, f] of Object.entries(parts)) { if (id === from) open = true; if (id === p.options.to) break; if (open) await f(); }
};

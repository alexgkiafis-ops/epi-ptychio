/* Plays the village after the tolls (docs/places/village.md), from the walk back to grandma's last word. Three ways:
     tools/turn.sh node tools/play.mjs tools/play/village.mjs /tmp/village [--way=intended|mistakes|fast] [--from=boat|relay|paper|ribbons|end|lamps] [--phone] [--size=390x844] [--limit=900]
   intended   as the design has it
   mistakes   a circle for what has one, the double ring too early, the wrong circles of the telegraph, two words that must not meet, wrong words, a reload in between
   fast       straight to the telegraph and past the boat, with no hint
   --from     begins there, with what is remembered by then */
import { RELAY, STATES } from '../../src/courses/k25/coast/village-play.js';
import { TRUTH_4A } from '../../src/courses/k25/coast/village-sheets.js';

export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', fast = way === 'fast', from = p.options.from ?? 'boat', P = 'game.place.probe.V.probe', PARTS = ['boat', 'relay', 'paper', 'ribbons', 'end'];
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null, said = [];
  const read = async () => { const l = (await p.read()).map(o => o.text); said.push(...l); for (const t of l) if (/(?<!ή )Λάθος/.test(t)) ok('nobody says «Λάθος»', false, t); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-5).join(' | '));
  const wants = async part => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); };
  const quiet = async (n = 14) => { for (let i = 0; i < n; i++) { await read(); await p.wait(.35); if (!await get(`${P}.listen || ${P}.busy || game.place.probe.talking`)) { await p.wait(.2); if (!await get(`${P}.listen || ${P}.busy || game.place.probe.talking`)) return; } } };
  const near = async (id, o, d = .5) => { const w = await get(`${P}.${id}.where(${JSON.stringify(o)})`); await p.go(w.x, w.z, { near: d }); await p.wait(.15); };
  const on = async id => { p.still = true; await p.use(id); p.still = false; await p.wait(.45); };
  const up = async (id, disc) => { await on(`${id}-${disc}-up`); ok(`${disc} is up`, await get(`${P}.${id === 'boat' ? 'B' : 'R'}.laid.includes('${disc}')`)); };
  const arrow = async (q, l, r) => { await on(`relay-${q}-${l}`); p.still = true; await near('R', { state: r }, .6); await p.act(); p.still = false; await p.wait(.35); const m = await get(`${P}.R.machine.moves.map(m => m.join())`); ok(`${q} ${l} → ${r}`, m.includes(`${q},${l},${r}`), m); };
  const lever = async id => { await p.use(`v-${id}`); await p.wait(1.5); };
  const warp = async (x, z, yaw, y = 1.05) => { await get(`game.warp(${x}, ${z}, ${yaw}, undefined, ${y}); 0`); await p.wait(.3); };

  /** On a phone the sheet is turned with its own button. */
  const sheetOn = async () => p.options.phone !== undefined ? get(`['[data-do=read]', '[data-do=next]', '.now button'].map(q => '.exam-sheet ' + q).find(q => document.querySelector(q)) ?? null`).then(q => q && p.click(q)) : p.key('KeyE');

  const FIRST = { seen: true, met: true, pier: true, hands: 4, rails: { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, letters: true, ribbon: true, walked: 6, lamp: true, wish: true, bridge: true, tries: 1, sheet: true };
  const boatDone = { back: true, pulls: { a: true, b: true }, swept: true, sails: true }, right = JSON.stringify({ discs: ['a', 'ab', 'none'].map(id => [id, RELAY.written?.[id] ?? '']), moves: RELAY.right.moves, start: RELAY.right.start, finals: RELAY.right.finals });
  const PRE = { boat: {}, relay: boatDone, paper: { ...boatDone, wish2: true, bench: true, relay: { n: 1, text: right }, wire: true }, ribbons: { ...boatDone, wish2: true, bench: true, wire: true, read: true, sheet2: true }, end: { ...boatDone, wish2: true, bench: true, wire: true, read: true, sheet2: true, eq: { y: true, turned: true, w: ['a', 'aba'], u: ['b', 'ab'] }, truth: true, ribbons: true }, lamps: { ...boatDone, wish2: true, bench: true, wire: true, read: true, sheet2: true, eq: { y: true, turned: true, w: ['a', 'aba'], u: ['b', 'ab'] }, truth: true, ribbons: true, bye: true } };
  await p.begin(); await get(`import('/src/content/bag.js').then(m => { m.takeBag(game); return 0; })`);
  await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/coast'] ??= {}, ${JSON.stringify({ ...FIRST, ...PRE[from], ...fast && from === 'boat' && { back: true } })}); save.keep(); })()`);
  await p.travel('k25/coast'); await p.wait(1.2);

  const boat = async () => {
    await warp(12, -22, 0); await wants('γιαγιά'); await p.use('granny'); await quiet(); heard('βάρκα'); ok('back', (await mem()).back);
    await p.go(-7.6, -11, { near: 1 }); await p.wait(1.5); await quiet(); await p.shot('01-levers'); await wants('ΣΚΟΙΝΙ'); await lever('rope'); await quiet(); heard('Έλυσες το σκοινί'); await wants('ΜΗΧΑΝΗ'); await lever('engine'); await quiet(); await p.wait(.5); await quiet(); ok('swept', (await mem()).swept);
    heard('Αυτή τη φορά βάζεις εσύ τους κύκλους'); await wants('Η μηχανή του σιλό μετράει μόνο ως τα'); await p.go(-4.4, -10.8, { near: .8 }); await p.wait(1); await p.shot('02-places'); await up('boat', 'p0'); await p.wait(.6); await p.shot('03-one'); await quiet(); heard('Δεμένη · σβηστή');
    if (wrong) { await on('boat-p2-up'); await quiet(); heard('έχει ήδη κύκλο'); ok('no second one', await get(`${P}.B.laid.length === 1`)); }
    await lever('rope'); await p.wait(.6); await wants('κύκλο'); await p.shot('04-pending'); await up('boat', 'p1'); await p.wait(1.2); await p.shot('05-arrow'); await quiet(); heard('το βέλος a γράφτηκε μόνο του');
    await lever('engine'); await p.wait(.6); await up('boat', 'p4'); await p.wait(1.2); await quiet();
    if (wrong) { await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1.2); await quiet(); ok('three circles are still there', await get(`${P}.B.laid.length === 3`)); await p.go(-4.4, -10.8, { near: 1 }); await p.wait(.5); await p.shot('w1-again'); }
    for (let i = 0; i < 9 && (await get(`${P}.B.laid.length`)) < 4; i++) { const g = await goal(); if (/Βάλε/.test(g)) await up('boat', 'p3'); else await lever(/ΜΗΧΑΝΗ/.test(g) ? 'engine' : 'rope'); await p.wait(1); await quiet(); }
    heard('Έχεις τέσσερις κύκλους'); await p.shot('06-four');
    for (let i = 0; i < 12 && await get(`${P}.B.missing.length`); i++) { const g = await goal(); ok('the goal names a lever', /ΣΚΟΙΝΙ|ΜΗΧΑΝΗ/.test(g), g); await lever(/ΜΗΧΑΝΗ/.test(g) ? 'engine' : 'rope'); await p.wait(1); await quiet(); }
    heard('μονές ή ζυγές'); await p.shot('07-eight'); const called = await get(`Object.fromEntries(${P}.B.laid.map(id => [${P}.B.words(id), id]))`), of = s => called[STATES[s].name];
    await wants('>'); await on(`boat-${of('tied-off')}-start`); await quiet(); heard('Σε ποιον κύκλο μπορεί να φύγει'); await wants('διπλό');
    if (wrong) { await on(`boat-${of('tied-on')}-final`); await quiet(); await wants('έτοιμο'); await p.use('granny'); await p.wait(3); await p.shot('w2-trial'); await quiet(40); heard('είναι ακόμα δεμένη'); await p.shot('w2-blame'); await wants('Βγάλε τον διπλό κύκλο'); await on(`boat-${of('tied-on')}-final`); }
    await on(`boat-${of('free-on')}-final`); await quiet(); await p.shot('08-ready'); await p.use('granny'); await p.wait(2.5); await p.shot('09-trial'); await quiet(50); heard('άναψε το ΝΑΙ'); ok('the boat sails', (await mem()).sails); await p.wait(1); await p.shot('10-sails'); await quiet(); heard('Ο Στάθης έχει');
    if (way === 'intended') { await p.until(`${P}.boat.waits() === 'berth'`, 100); await p.use('v-ride'); await p.wait(1); await p.shot('11-aboard'); await p.wait(9); await p.shot('12-way'); await p.wait(10); await p.shot('12b-way'); await p.until(`${P}.boat.waits() === 'far'`, 60); await wants('Κατέβα'); await p.shot('13-far'); await p.act(); await p.wait(1.2); ok('he stands at the bridge', await get('game.hero.z < -40 && game.hero.y > .9'), await get('JSON.stringify([game.hero.x, game.hero.y, game.hero.z])')); await warp(6, -4, 1.5); }
  };
  const relay = async () => {
    await p.go(37.4, -1.4, { near: .6 }); await p.wait(.6); await p.shot('20-office'); await wants('Στάθη'); await p.use('stathis'); await quiet(); heard('τελειώνει με παύλα και τελεία'); ok('wish2', (await mem()).wish2); await wants('εργαστήρι');
    await p.go(21, -.6, { near: .8 }); await p.wait(1.5); await p.shot('21-bench'); await quiet(20); ok('bench', (await mem()).bench); await p.go(21, -6, { near: .6 }); await p.wait(.4); await quiet(); heard('Βάλε όσους κύκλους χρειάζονται'); await p.shot('22-six');
    if (wrong) {   /* the circles that remember the wrong thing: it says so by itself */
      await up('relay', 'had'); await quiet(); heard('φεύγει ένα βέλος a'); await up('relay', 'none'); await up('relay', 'a');
      for (const [q, l, r] of [['none', 'a', 'a'], ['none', 'b', 'none'], ['a', 'a', 'a'], ['a', 'b', 'had'], ['had', 'a', 'had'], ['had', 'b', 'had']]) await arrow(q, l, r);
      await on('relay-none-start'); await on('relay-had-final'); await p.shot('w3-built'); await p.use('v-trial'); await p.wait(4); await p.shot('w3-reads'); await quiet(60); await p.shot('w3-blame'); heard('Αυτός ο κύκλος δεν λέει πώς τελειώνει η λέξη'); await wants('Βγάλε τον κύκλο'); await on('relay-had-down'); ok('down, and its arrows with it', await get(`${P}.R.laid.length === 2 && ${P}.R.machine.moves.length === 3`));
      await up('relay', 'ab'); await arrow('a', 'b', 'ab'); await arrow('ab', 'a', 'none'); await arrow('ab', 'b', 'none'); await on('relay-ab-final'); await p.use('v-trial'); await quiet(60); heard('Μετά το a που μόλις ήρθε'); await p.shot('w4-back'); await wants('Σήκωσε το βέλος a'); await arrow('ab', 'a', 'a');
    } else {
      await up('relay', 'a'); await quiet(); heard('φεύγει ένα βέλος a'); await on('relay-a-a'); await p.wait(.3); await p.shot('23-held'); await p.key('KeyQ'); await p.wait(.3); await up('relay', 'ab'); await up('relay', 'none');
      for (const [q, l, r] of RELAY.right.moves) await arrow(q, l, r);
      await p.shot('24-laid'); await wants('>'); await on('relay-none-start'); await wants('διπλό'); await on('relay-ab-final');
    }
    await wants('δοκιμής'); await p.use('v-trial'); await p.wait(3.5); await p.shot('25-trial'); await quiet(80); ok('the telegraph works', (await mem()).wire); heard('Ο τηλέγραφος δεν θα ξαναρωτήσει'); heard('Φτάνουν τρεις κύκλοι'); await p.shot('26-works');
  };
  const paper = async () => {
    await p.go(21, -.6, { near: 1 }); await p.wait(1); await wants('χαρτί'); await p.use('stathis'); await p.wait(2); await p.shot('30-flip'); for (let i = 0; i < 30 && await get(`${P}.paper?.phase`) !== 'draw'; i++) { await read(); await p.wait(.5); if (i === 4 || i === 6 || i === 14) await p.shot(`31-read-${i}`); if (await get(`${P}.paper?.phase === 'read' && !game.place.probe.talking`)) await sheetOn(); }
    await quiet(); heard('Εδώ διαλέγεις μόνος σου'); await p.shot('32-draw');
    const put = async m => { for (const [q, l, r] of m) await arrow(q, l, r); };
    if (wrong) {
      for (const d of ['empty', 'none']) await up('relay', d); await p.shot('w5-two'); await put([['empty', 'a', 'empty'], ['empty', 'b', 'empty'], ['none', 'a', 'none'], ['none', 'b', 'none']]); await on('relay-empty-start'); await on('relay-empty-final'); await p.wait(.3); await p.shot('w5-built'); await p.key('KeyT'); await p.wait(3); await p.shot('w5-read'); await quiet(80); await p.shot('w5-blame'); heard('φτάνουν και οι δύο στον q_0'); console.log('goal after it:', await goal()); await p.use('granny'); await quiet(40); await p.key('KeyX'); await p.wait(.5); ok('all down', await get(`${P}.R.laid.length === 0`));
    }
    for (const d of ['empty', 'a', 'ab', 'none']) await up('relay', d);
    await put([['empty', 'a', 'a'], ['empty', 'b', 'ab'], ['a', 'a', 'none'], ['a', 'b', 'ab']]); await p.shot('33-half'); await put([['ab', 'a', 'a'], ['ab', 'b', 'none'], ['none', 'a', 'none'], ['none', 'b', 'none']]); await on('relay-empty-start'); for (const d of ['empty', 'a', 'ab']) await on(`relay-${d}-final`);
    await p.shot('34-built'); await p.key('KeyT'); await p.wait(3); await p.shot('35-reads'); await p.until('game.mem.sheet2', 40); await p.wait(1.6); await p.shot('36-said'); await quiet(40); for (let i = 0; i < 30 && !(await mem()).sheet2; i++) { await read(); await p.wait(.5); } for (let i = 0; i < 20 && await get(`!!${P}.paper`); i++) { await sheetOn(); await p.wait(.6); } await quiet(); ok('ten points', (await mem()).sheet2); heard('Δέκα μονάδες'); await p.wait(.5); await p.shot('37-after');
  };
  const type = async w => { for (const c of w) { await p.key(c === 'a' ? 'Digit1' : 'Digit2'); await p.wait(.12); } }, send = async w => { await type(w); await p.key('KeyT'); await p.wait(.6); };
  const ribbons = async () => {
    await p.go(39.6, -1.7, { near: .6 }); await p.wait(2); await quiet(); await p.shot('40-office'); heard('τη λέω x'); await wants('b'); await p.use('v-keys'); await p.wait(.4); if (wrong) { await send('a'); await quiet(); heard('Θέλω τη λέξη b'); } await send('b'); await quiet(); heard('Αυτό γράφεται xy'); await p.shot('41-glued');
    await p.use('v-board'); await p.wait(1); await quiet(); heard('λέγεται παλίνδρομο'); await p.shot('42-turned'); await quiet(); heard('wba = abw'); await p.use('v-keys'); await p.wait(.4);
    if (wrong) { await send('b'); await p.shot('w6-b'); await quiet(); heard('Διαφέρουν στο'); await send(''); await quiet(); heard('η λέξη χωρίς κανένα γράμμα'); }
    await type('a'); await p.shot('43-typed'); await p.key('KeyT'); await p.wait(.7); await p.shot('44-solution'); await quiet(); heard('Η a είναι λύση'); if (wrong) { await send('a'); await quiet(); heard('τη βρήκες ήδη'); } await send('aba'); await quiet(); heard('a(ba)^n'); await quiet(); heard('u^Rab = bau');
    await send('b'); await p.shot('45-u'); await quiet(); await send('ab'); await quiet(); heard('a^nb'); await p.use('v-board'); await p.wait(1.5); await p.shot('46-sheet');
    let shots = 0, bad = !wrong; for (let n = 0; n < 60 && !(await mem()).truth; n++) {
      const [q, ids, ask] = await get(`(e => e ? [e.innerText, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => [b.dataset.do.slice(6), b.innerText]), e.dataset.ask ?? null] : ['', [], null])(document.querySelector('.exam-sheet'))`);
      if (!q) { await quiet(); continue; }
      const plain = t => t.replace(/[^Ͱ-Ͽἀ-῿]/g, ''), item = TRUTH_4A.parts[0].items.find(i => ids.some(([, t]) => i.reasons.some(r => plain(t).includes(plain(r.text))))), good = item?.reasons.find(r => r.ok); let pick = null;
      if (item) { const r = bad ? good : (bad = true, item.reasons.find(r => !r.ok && ids.some(([, t]) => plain(t).includes(plain(r.text))))) ?? good; pick = ids.find(([, t]) => plain(t).includes(plain(r.text)))?.[0]; }
      else if (ids.some(([id]) => id === 'true')) pick = String(TRUTH_4A.parts[0].items.find(i => q.includes(`(${i.id}) είναι`))?.truth);
      if (n < 3 || shots < 4 && ids.length) await p.shot(`47-${++shots}-${ask}`);
      if (pick) await p.click(`.exam-sheet [data-do="piece:${pick}"]`); else await sheetOn(); await p.wait(.6);
    }
    ok('the truth is written', (await mem()).truth); await quiet(); heard('Ποιον λόφο λέει; Εδώ γύρω δεν έχει'); ok('ribbons', (await mem()).ribbons); await p.wait(1.5); await p.shot('48-leaves');
  };
  const end = async () => { await p.go(22, -7, { near: 1 }); await p.wait(1); await quiet(); heard('Έφαγες, έτσι;'); await p.wait(.5); console.log('goal at the end:', await goal()); await p.shot('50-end'); ok('nobody sits at the telegraph office', await get(`game.place.probe.V.stathisGone`)); await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1.5); await quiet(); console.log('goal after a reload:', await goal()); await p.shot('51-reload'); };
  const lamps = async () => {
    for (const [i, x, z] of [[1, 36.4, .8], [3, 3.6, 10.2], [5, -9.8, 7.2], [6, -9.8, -11], [7, 10.4, -39.6], [8, -8.4, 25.6]]) {
      await warp(x, z, 0, x > 30 ? 3.2 : 1.05); await p.use(`v-lamp-${i}`); await p.wait(1.2); await p.shot(`60-lamp-${i}`);
      for (let n = 0; n < 24 && !(await mem()).lights?.[i]; n++) {
        const r = await p.read(); said.push(...r.map(o => o.text)); const s = await get(`(e => e ? { answers: e.answers ?? null, best: e.best, ids: e.ids ?? null } : null)(${P}.lamps.exercise)`);
        if (r.ask) { await p.shot(`61-ask-${i}`); const n0 = s.answers.findIndex(a => a === s.best); await p.choose((wrong && !said.wrong ? (said.wrong = true, n0 === 0 ? 1 : 0) : n0) + 1); } else if (s && !s.answers && await get(`${P}.lamps.asking !== null`)) { await p.shot(`61-word-${i}`); for (const c of s.best) await p.key(c === 'a' ? 'Digit1' : 'Digit2'); await p.key('KeyT'); }
        await p.wait(.6);
      }
      ok(`lantern ${i} burns`, (await mem()).lights?.[i]); await quiet(); await p.shot(`62-lit-${i}`);
    }
  };

  if (from === 'lamps') return lamps();
  const run = { boat, relay, paper, ribbons, end };
  if (fast && from === 'boat') await warp(24, -2, 1.5);
  for (const part of PARTS.slice(fast && from === 'boat' ? 1 : PARTS.indexOf(from), p.options.to ? PARTS.indexOf(p.options.to) + 1 : 9)) { console.log(`---------- ${part}`); await run[part](); }
};

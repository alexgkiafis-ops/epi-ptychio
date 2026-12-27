/* Plays the mountain (docs/places/mountain.md, 6) from the platform to the plateau. Three ways, as plain.mjs:
     tools/turn.sh node tools/play.mjs tools/play/mountain.mjs /tmp/mountain [--way=intended|mistakes|fast] [--from=start|hoist|walk|yard|ribbon|shafts|lift|sheet|deck|cabin|upper] [--to=…] [--phone] [--limit=900]
   intended   every step, every line read
   mistakes   the wrong arrow, a wrong rule on the bench, every wrong strip of the heap, wrong rules at the great lift, the wrong side of the switch, a wrong
              piece in every question of a sheet, a sheet left in the middle, a lantern answered wrongly, and a reload in between
   fast       straight to the great lift and on, without the hoist and the yard
   --from     begins with what is remembered by then. --to: stops before that part. A part that breaks is told, and the next one begins where it should */
import { JUN26_2B, june2a } from '../../src/courses/k25/mountain/papers.js';
import { modelRows } from '../../src/ui/marking.js';

export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from ?? 'start', P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  const said = [], read = async () => { const l = (await p.read()).map(o => o.text); said.push(...l); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-4).join(' | '));
  const wants = async part => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); };
  const quiet = async () => { for (let i = 0; i < 14; i++) { await read(); await p.wait(.35); if (!await get(`${P}.talking || ${P}.busy || ${P}.turning`)) return; } };
  const at = (id, o) => get(`${P}.F['${id}'].where(${JSON.stringify(o)})`), pt = id => get(`${P}.P['${id}']`), go = (w, near = .4) => p.go(w.x, w.z, { near });
  const steps = async (list, near = 1) => { for (const [x, z] of list) await p.go(x, z, { near }); };
  const use = id => p.use(id);
  /** The word from the > along the arrows of the hoist. */
  const arrow = async (i, to) => { p.still = true; await go(await at('hoist', { arrow: i }), .25); await go(await at('hoist', { state: to }), .6); p.still = false; await p.wait(.35); };
  /** One rule on one stone, with the hands: E at the stone, then its number. */
  const cut = async (id, sign, rule) => {
    const [i, k] = await get(`(s => { const i = s.form.indexOf('${sign}'); return [i, s.hands.options(i).findIndex(o => o.rule[1].join('') === '${rule}')]; })(${P}.B['${id}'])`);
    if (i < 0 || k < 0) return void ok(`${id}: ${sign} → ${rule || 'ε'} can be used`, false, await get(`${P}.B['${id}'].form.join('')`));
    await use(`${id}-stone-${i}`); await p.wait(.3); await p.key(`Digit${k + 1}`); await p.wait(.5);
  };
  /** Rules of his own, sign by sign with the number keys. */
  const signs = async t => { for (const c of t) { const n = await get(`${P}.B.lift.hands.choices().indexOf('${c}')`); if (n < 0) return void ok(`${c} can be written`, false, t); await p.key(`Digit${n + 1}`); await p.wait(.12); } };
  const rule = async (left, body) => {
    await use('lift-slab'); await p.wait(.3); if (!await get(`!!${P}.B.lift.hands.pen`)) { await p.key('Digit1'); await p.wait(.3); }
    await signs([left, ...body || 'ε']); await p.key('KeyF'); await p.wait(.4); ok(`${left} → ${body || 'ε'} stands there`, await get(`${P}.B.lift.lines.some(l => l.rule?.[0] === '${left}' && l.rule[1].join('') === '${body}')`), await get(`${P}.B.lift.text()`));
  };
  const wipe = async () => { if (!await get(`${P}.B.lift.text()`)) return; await use('lift-slab'); await p.wait(.3); await p.key('KeyX'); await p.wait(.4); }, pull = async (id, secs = 60) => { await use(`${id}-lever`); await p.wait(1); await p.until(`!${P}.busy || ${P}.talking`, secs); await quiet(); };
  /** A sheet, from the first E to the last. With mistakes: a wrong piece first, and once it is left and taken again. */
  const fill = async (sheet, key) => {
    const flat = t => t.replace(/[^\p{L}\d]/gu, ''), put = new Set(), bad = new Set(), done = `!!game.mem.${key}?.done`; let left = !wrong, shots = 0, n = 0; const model = sheet.parts.find(x => x.ask === 'grammar'), rows = model && modelRows(model);
    for (; n < 180 && !await get(done); n++) {
      const [ask, q, ids, late] = await get(`(e => e ? [e.dataset.ask ?? null, e.querySelector('.asked').textContent || e.innerText, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => b.dataset.do.slice(6)), !!e.querySelector('[data-do=later]')] : [null, '', [], false])(document.querySelector('.exam-sheet'))`);
      if (!q) { if (n > 4 && !await get(`${P}.busy || ${P}.talking || ${P}.giving`)) await use('eleftheria'); await quiet(); await p.wait(.4); continue; }
      if (ask && ids.length && !put.has(ask)) { await p.shot(`s-${key}-${++shots}-${ask}`); put.add(ask); }
      if (ask && ids.length && !left && put.size > 1) { left = true; await p.key('KeyQ'); await p.wait(1.5); await quiet(); ok(`${key}: the draft is kept`, await get(`!!game.mem.${key}?.kept`)); continue; }
      if (ask === 'grammar' && ids.length) {
        for (const [i, a] of model.rows.entries()) {
          if (p.phone) { if (i) await p.click(`.exam-sheet [data-do="row:${a}"]`); } else await p.key(`Digit${i + 1}`); await p.wait(.2);
          const old = await get(`document.querySelectorAll('.exam-sheet .rule')[${i}].querySelector('span').innerText.replace(/\\s/g, '')`), will = rows[a].join('');
          if (old === will) continue;
          for (let k = 0; k < [...old].length; k++) { if (p.phone) await p.click('.exam-sheet [data-do=undo]'); else await p.key('KeyX'); await p.wait(.15); }
          for (const t of rows[a]) { await p.click(`.exam-sheet [data-do="piece:${t}"]`); await p.wait(.16); }
        }
        await p.shot(`s-${key}-rules`); if (p.phone) await p.click('.exam-sheet [data-do=read]'); else await p.key('KeyR'); await p.wait(1); continue;
      }
      let pick = null;
      if (ask === 'gap' && ids.length) { const g = sheet.parts.flatMap(x => Object.values(x.gaps ?? {})).find(x => flat(q).includes(flat(x.ask)) && x.choices.length >= ids.length), no = g?.choices.findIndex(c => !c.ok); if (g) { pick = `${g.choices.findIndex(c => c.ok)}`; if (wrong && !bad.has(g) && ids.includes(`${no}`)) { bad.add(g); pick = `${no}`; } } }
      if (ask === 'order' && ids.length) { const part = sheet.parts.find(x => x.ask === 'order' && x.steps.some(t => ids.includes(t.id))); pick = part?.steps.find(t => ids.includes(t.id))?.id; if (wrong && !bad.has(part) && part && part.steps.filter(t => ids.includes(t.id)).length === 1 && part?.wrong?.some(t => ids.includes(t.id))) { bad.add(part); pick = part.wrong.find(t => ids.includes(t.id)).id; } }
      const tap = !pick && p.phone && await get(`['.lines li.bad[data-do]', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`);
      if (pick) await p.click(`.exam-sheet [data-do="piece:${pick}"]`); else if (tap) await p.click(`.exam-sheet ${tap}`); else await p.key('KeyE');
      await p.wait(.55);
    }
    ok(`${key}: the sheet is written`, await get(done), `${n} rounds, asks ${await get(`document.querySelector('.exam-sheet')?.innerText.slice(0, 300) ?? 'nothing'`)}`); await quiet();
  };
  const MET = { seen: true, met: true, heard1: true }, ROPE = { ...MET, rode: 2, heard2: true, drawn: true }, WALKED = { ...ROPE, walked: 3, lang: true, paper: true }, MADE = { ...WALKED, despo: true, stone: true, made: 3 }, GAVE = { ...MADE, gave: true, heard3: true }, OUT = { ...GAVE, heard4: true, heard5: true, tried: true, out: true, shafts: { n: 1, text: 'Y → ε' } }, UP = { ...OUT, mitsos: true, asked: true, helped: true, up: true, pulled: 1, lift: { n: 6, text: 'S → XY\nX → aXb\nX → ε\nY → bYc\nY → ε' } };
  const PRE = { start: [{}, null], hoist: [MET, 'hoist'], walk: [ROPE, 'hoist'], yard: [WALKED, 'hoist'], ribbon: [MADE, 'yard'], shafts: [GAVE, 'shafts'], lift: [way === 'fast' ? { seen: true, met: true } : OUT, 'lift'], sheet: [UP, 'lift'], deck: [{ ...UP, sheetA: { n: 1, done: true } }, 'deck'], cabin: [{ ...UP, sheetA: { n: 1, done: true }, deck: true, trials: 3, heard6: true, both: true }, 'deck'], upper: [{ ...UP, sheetA: { n: 1, done: true }, deck: true, trials: 3, heard6: true, both: true, crossed: true }, 'upper'] };
  const begin = async id => {
    const [m, place] = PRE[id];
    await get(`(async () => { const { save } = await import('/src/game/save.js'); const m = save.course('k25').places['k25/mountain'] ??= {}; for (const k in m) delete m[k]; Object.assign(m, ${JSON.stringify({ ...m, ...place && { at: { n: 1, text: place } } })}); save.keep(); })()`);
    await p.travel('k25/mountain'); await p.wait(1);
  };
  const parts = {
    start: async () => {
      if (way === 'fast') return;
      await p.wait(1.2); await p.shot('01-arrive'); await p.key('KeyE'); await p.wait(1.5); await wants('Μίλα στη γιαγιά'); await use('telescope'); await p.wait(1.5); await p.shot('02-telescope'); await quiet(); heard('Κάποιος είναι κλεισμένος μέσα');
      if (!(await mem()).met) { await go(await get(`({ x: ${P}.granny.x, z: ${P}.granny.z })`), 2.5); await p.wait(.8); } await quiet(); heard('Φτάσαμε στο Βουνό'); ok('met', (await mem()).met); await wants('ως το πηγάδι');
      await p.go(56, 3, { near: 1.5 }); await p.wait(.5); await quiet(); heard('δεν ρωτάει κανέναν'); await p.go(45, 9, { near: 1.5 });
    },
    hoist: async () => {
      const c = await pt('hoist'); await p.go(c.x, c.z, { near: .6 }); await p.wait(.6); await quiet(); heard('Τράβα τον μοχλό «Κάτω»'); await wants('Κάτω'); await p.shot('03-hoist');
      if (wrong) { await use('hoist-up'); await quiet(); heard('Είναι ήδη πάνω'); }
      for (let i = 0; i < 2; i++) { await use('hoist-down'); await p.wait(1.4); await quiet(); } await p.shot('04-down'); heard('μπαίνει ένα βάρος'); ok('two storeys', await get(`${P}.depth`) === 2); ok('he went with it', await get('game.hero.y') < -5, await get('game.hero.y')); await wants('Πάνω');
      for (let i = 0; i < 2; i++) { await use('hoist-up'); await p.wait(1.4); await quiet(); } heard('Η στοίβα άδειασε'); ok('up again', await get(`!${P}.depth`) && await get('game.hero.y > -.1'), await get(`[${P}.depth, game.hero.y].join()`)); await p.wait(.6);
      const g = await pt('hoistGate'); await p.go(g.x, g.z + 2.4, { near: .6 }); await p.wait(2.6); await p.shot('05-drawing'); await quiet(); heard('λέγεται αυτόματο στοίβας'); ok('drawn', (await mem()).drawn);
    },
    walk: async () => {
      const q = await at('hoist', { state: 'q_0' }), start = async () => { p.still = true; await go(q, .5); p.still = false; await p.wait(.5); await quiet(); };
      await start(); heard('Περπάτα τη λέξη aabb'); heard('τι διαβάζει, τι βγάζει'); await wants('Για κοίτα το τρένο μας. Θα βγει με την'); await p.shot('06-plate');
      if (wrong) { await go(await at('hoist', { arrow: 1 }), .3); await p.wait(.5); await quiet(); heard('Η λέξη τώρα θέλει a'); await start(); }
      await arrow(0, 'q_0'); await arrow(0, 'q_0'); await quiet(); heard('Διαβάζει b και βγάζει ένα a'); await p.shot('07-two'); await arrow(1, 'q_1'); await arrow(2, 'q_1'); await p.wait(1); await p.shot('08-yes'); await quiet(); heard('η στοίβα είναι άδεια'); ok('aabb', (await mem()).walked === 1);
      await start(); heard('Τώρα περπάτα τη λέξη aab'); await arrow(0, 'q_0'); await arrow(0, 'q_0'); await arrow(1, 'q_1'); await p.wait(1); await p.shot('09-no'); await quiet(); heard('τελική κατάσταση και άδεια στοίβα'); ok('aab', (await mem()).walked === 2);
      await start(); heard('Τώρα περπάτα τη λέξη abb'); await arrow(0, 'q_0'); await arrow(1, 'q_1'); await p.wait(.6); await quiet(); if ((await mem()).walked < 3) { await go(await at('hoist', { arrow: 2 }), .3); await p.wait(1); await quiet(); } await p.shot('10-stuck'); heard('η στοίβα είναι άδεια'); heard('Γι’ αυτό ΟΧΙ'); ok('abb', (await mem()).walked === 3);
      heard('το n μπορεί'.replace('το', 'Το')); ok('language', (await mem()).lang); await p.go(45, 9, { near: 1.5 }); await p.go(45, 4, { near: 1.2 }); await p.wait(.6); await quiet(); heard('((q_0, a, ε), (q_0, a))');
    },
    yard: async () => {
      await wants('Δέσπω'); await p.go(46, -4, { near: 1.2 }); await use('despo'); await quiet(); heard('σκαλίζω δύο κανόνες'); await p.go(46, -7, { near: .8 }); await p.wait(.6); await quiet(); heard('στη θέση του S βάλε aSb'); await wants('S → aSb'); await p.shot('11-yard');
      await cut('yard', 'S', 'aSb'); await quiet(); await cut('yard', 'S', 'aSb'); await quiet(); heard('μη βάλεις τίποτα'); await wants('S → ε'); await p.shot('12-bench'); if (wrong) { await cut('yard', 'S', 'aSb'); await quiet(); heard('τα έχεις ήδη'); }
      await cut('yard', 'S', ''); await p.shot('13-aabb'); await quiet(); heard('λέγονται παραγωγή'); ok('aabb', (await mem()).made === 1); await wants('λέξη ab');
      if (wrong) { await cut('yard', 'S', ''); await quiet(); heard('Θέλουμε την ab'); await wants('Πάρε πίσω'); await p.key('KeyZ'); await p.wait(.5); await p.reload(); await p.begin(); await p.travel('k25/mountain'); await p.wait(1); ok('it is remembered', (await mem()).made === 1); await p.go(46, -7, { near: .8 }); }
      await cut('yard', 'S', 'aSb'); await cut('yard', 'S', ''); await quiet(); heard('λέγονται μη τερματικά'); ok('ab', (await mem()).made === 2);
      for (let i = 0; i < 3; i++) await cut('yard', 'S', 'aSb'); await cut('yard', 'S', ''); await quiet(); heard('S → aSb | ε'); ok('aaabbb', (await mem()).made === 3); await p.shot('14-ribbon');
      if (await get(`!!${P}.room && !!game.place.spots.find(s => s.id === 'book-grammars')?.when()`)) { await use('book-grammars'); await p.wait(.8); await p.shot('15-book'); }
    },
    ribbon: async () => { await wants('κορδέλα'); await p.go(43, 2, { near: 1.5 }); const g = await pt('hoistGate'); await p.go(g.x + .4, g.z + 2.4, { near: .8 }); await use('ribbon'); await p.wait(5); await p.shot('16-runs'); await p.until('game.mem.gave', 60); await quiet(); heard('γραμματική χωρίς συμφραζόμενα'); await wants('διπλό ασανσέρ'); },
    shafts: async () => {
      await p.go(12, 1, { near: 1.5 }); await p.wait(.6); await quiet(); heard('Κόλλησα ανάμεσα σε δύο ορόφους'); await p.shot('20-shafts'); await p.go(6, -5, { near: 1 }); await p.wait(.6); await quiet(); heard('Φτιάξε μια δική σου λέξη που να βγάζει'); await p.shot('21-bench');
      await cut('shafts', 'S', 'XY'); await cut('shafts', 'X', ''); await cut('shafts', 'Y', 'cYd'); await quiet(); await cut('shafts', 'Y', 'cYd'); await quiet(); heard('το Y δεν φεύγει ποτέ'); await wants('σωρό'); await p.shot('22-dead');
      if (wrong) { await pull('shafts'); heard('Λείπει ακόμα κανόνας'); }
      const lay = async body => { await use('shafts-heap'); await p.wait(.3); const n = await get(`${P}.B.shafts.hands.heap.filter(h => h.there).findIndex(h => h.rule[1].join('') === '${body}')`); await p.key(`Digit${n + 1}`); await p.wait(.4); ok(`carries Y → ${body || 'ε'}`, await get(`!!${P}.B.shafts.held`)); await use('shafts-slab'); await p.wait(.5); ok('it lies', !await get(`${P}.B.shafts.missing`)); };
      if (wrong) for (const [b, part] of [['c', 'δεξιά καμπίνα δεν ξανανέβηκε'], ['cd', 'τουλάχιστον ένα c'], ['X', 'δύο φορές']]) { await lay(b); await pull('shafts'); await p.shot(`w-Y${b}`); heard(part); await wants(await get(`!!${P}.help`) ? 'φανάρι' : 'Σήκωσε'); await use('shafts-slab'); await p.wait(.5); await p.key('KeyQ'); await p.wait(.4); }
      await lay(''); await wants('Τράβα τον μοχλό'); await use('shafts-lever'); await p.wait(5); await p.shot('23-plays'); await p.until('game.mem.out', 60); await quiet(); heard('Θα κατέβω με τα πόδια'); heard('δεν χρειάζεται να είναι ίσα'); await p.shot('24-out'); await wants('πλάτωμα');
      const s = await pt('stairsFoot'), t = await pt('stairsTop'); await p.go(s.x + 1, s.z, { near: 1 }); await p.go(t.x - 1, t.z, { near: 1 }); await p.wait(.5); ok('on the terrace', await get(`${P}.area`) === 'terrace', await get('[game.hero.x, game.hero.y, game.hero.z].join()')); await p.shot('25-terrace');
      const ask = async () => { const s = await p.state(); return s.asking; }; await use('lantern-7'); await p.wait(1); await read(); if (await ask()) { await p.shot('26-lantern'); await p.choose(1); await quiet(); } else ok('the lantern asks', false, JSON.stringify(await p.state()).slice(0, 300));
    },
    lift: async () => {
      if (way !== 'fast') { await p.go(-33, 2, { near: 1.5 }); } await wants('Μήτσο'); await use('mitsos'); await quiet(); heard('ξεκινάει από την κόκκινη'.replace('ξ', 'Ξ')); const b = await get(`${P}.B.lift.where('slab')`); await p.go(b.x + 1.4, b.z + 2, { near: 1.2 }); await p.wait(.6); await quiet(); heard('έβγαλαν όλους τους κανόνες'); await wants('ρώτα τη γιαγιά'); await p.shot('30-slab');
      await use('granny'); await quiet(); heard('Γράψε πρώτα τον κανόνα S → XY');
      if (wrong) {
        await pull('lift'); heard('δεν έχει κανέναν κανόνα');
        for (const [name, list, part] of [['abc', [['S', 'aSbc'], ['S', '']], 'δύο ορόφους και ανέβηκε έναν'], ['cb', [['S', 'XY'], ['X', 'aXb'], ['X', ''], ['Y', 'cYb'], ['Y', '']], 'Τα c πρέπει να είναι μετά'], ['dead', [['S', 'XY'], ['X', 'aXb'], ['X', ''], ['Y', 'bYc']], 'Το Y δεν φεύγει']]) { await wipe(); for (const [l, r] of list) await rule(l, r); await use('lift-lever'); await p.wait(6); await p.shot(`w-${name}`); await p.until(`!${P}.busy || ${P}.talking`, 60); await quiet(); heard(part); if (name === 'cb') { const h = await get(`${P}.help`); ok('sent to a lantern', !!h, JSON.stringify(h)); await wants('φανάρι'); } }
        await wipe();
      }
      for (const [l, r] of [['S', 'XY'], ['X', 'aXb'], ['X', ''], ['Y', 'bYc'], ['Y', '']]) await rule(l, r); await p.shot('31-written'); await wants('Τράβα τον μοχλό'); await use('lift-lever'); await p.wait(7); await p.shot('32-plays'); await p.until('game.mem.up', 60); await quiet(); heard('Σταμάτησε στην κόκκινη γραμμή');
    },
    sheet: async () => { await wants('χαρτί'); await use('eleftheria'); await p.wait(.5); await fill(june2a((await mem()).lift?.text), 'sheetA'); heard('καμία άλλη'); await wants('Ανέβα'); const c = await get(`(c => ({ x: c.x, z: c.z }))(${P}.room.cars.big)`); await p.go(c.x, c.z, { near: .5 }); await p.act(); await p.wait(4); await p.shot('33-ride'); await p.until(`!${P}.busy`, 40); ok('on the deck', await get('game.hero.y') > 23, await get('game.hero.y')); },
    deck: async () => {
      await p.go(-55, 1.6, { near: 1 }); await p.wait(.6); await quiet(); await p.shot('40-deck'); if (!(await mem()).deck) { await use('mitsos'); await quiet(); } heard('Η καμπίνα φεύγει μόνο αν'); await wants('δοκιμής');
      for (let i = 0; i < 3; i++) { await use('deck-lever'); await p.wait(1.2); await read(); await p.wait(4); await p.shot(`41-trial-${i}`); await p.until(`game.mem.trials > ${i}`, 60); await quiet(); } heard('Δύο φορές ΝΑΙ'); heard('το τρίτο από το τέλος είναι b'); heard('η στοίβα ήταν άδεια'); await wants('διακόπτη');
      await p.go(-68, 1.4, { near: 1 }); await p.wait(.5); await quiet(); heard('με μία στοίβα');
      if (wrong) { await use('switch'); await p.wait(1); await read(); await p.choose(2); await p.wait(2); await p.shot('w-either'); await quiet(); heard('Πρέπει να πουν ΝΑΙ και τα δύο'); }
      await use('switch'); await p.wait(1); await read(); await p.shot('42-switch'); await p.choose(1); await p.wait(1); await quiet(); heard('λέγονται τομή'); ok('both', (await mem()).both); await wants('καμπίνα');
    },
    cabin: async () => { const c = await pt('cabin'); await p.go(c.x, c.z, { near: .6 }); await p.act(); await p.wait(9); await p.shot('43-cable'); await quiet(); await p.until('game.mem.crossed', 60); await quiet(); heard('Αυτό είναι θεώρημα'); ok('over there', await get('game.hero.y') > 45, await get('[game.hero.x, game.hero.y].join()')); await p.shot('44-there'); },
    upper: async () => { await p.go(-113, 1, { near: 1.2 }); await wants('χαρτί'); await use('eleftheria'); await p.wait(.5); if (!(await mem()).sheetA?.done) await fill(june2a((await mem()).lift?.text), 'sheetA'); await fill(JUN26_2B, 'sheetB'); heard('ισχύει για όλες'); await p.wait(1); await p.shot('45-lights'); await wants('Οροπέδιο'); await use('west'); await p.wait(2); await read(); await p.shot('46-west'); }
  };
  await p.begin(); let open = false, fresh = true;
  for (const [id, f] of Object.entries(parts)) {
    if (id === from) open = true; if (id === p.options.to) break; if (!open || way === 'fast' && ['start', 'hoist', 'walk', 'yard', 'ribbon', 'shafts'].includes(id)) continue;
    console.log(`\n==================== ${id}`); if (fresh) await begin(id); fresh = false;
    try { await f(); } catch (e) { fresh = true; ok(`${id} went through`, false, e.message.slice(0, 500)); await p.shot(`x-${id}`).catch(() => {}); if (/closed|crash/i.test(e.message)) throw e; }
  }
};

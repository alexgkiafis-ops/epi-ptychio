/* Plays the plateau (docs/places/plateau.md, 6) from the upper station to the inner door. Three ways, as coast.mjs:
     tools/turn.sh node tools/play.mjs tools/play/plateau.mjs /tmp/plateau [--way=intended|mistakes|fast] [--from=start|strip|post|shelves|wall|june|gate|july|out] [--to=…] [--phone] [--limit=900]
   intended   every step, every line read
   mistakes   the b first, off the tape, both wrong plates, both wrong plates of the lights, wrong shelves, a lamp that is the same, one machine after the other,
              the wrong time for the gate, a wrong piece in every question of a sheet, a sheet left in the middle, and a reload in between
   fast       straight to the gate
   --from     begins with what is remembered by then. --to: stops before that part */
import { JUL14_3, JUN26_3 } from '../../src/courses/k25/plateau/papers.js';

export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from ?? (way === 'fast' ? 'gate' : 'start'), P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  const said = [], read = async () => { const l = (await p.read()).map(o => o.text); said.push(...l); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-4).join(' | '));
  const wants = async part => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); };
  const until = (code, secs = 40) => p.until(code, secs), quiet = async () => { for (let i = 0; i < 25; i++) { await read(); await p.wait(.4); if (!await get(`${P}.talking || ${P}.busy`)) return; } };
  const far = async w => { for (let i = 0; i < 12; i++) { const h = await get('({ x: game.hero.x, z: game.hero.z })'), d = Math.hypot(w.x - h.x, w.z - h.z); if (d < 24) return; await p.go(h.x + (w.x - h.x) * 18 / d, h.z + (w.z - h.z) * 18 / d, { near: 3 }); } };
  const go = async (w, near = .4) => { await far(w); await p.go(w.x, w.z, { near }); }, use = async id => { const s = await get(`(s => s && { x: s.who?.x ?? s.x, z: s.who?.z ?? s.z })(game.place.spots.find(s => s.id === '${id}'))`); if (s) await far(s); await p.use(id); };
  const at = (m, o) => get(`(w => w && { x: w.x, z: w.z })(${P}.${m}.where(${JSON.stringify(o)}))`), sq = async (m, i, near = .3) => { p.still = true; await go(await at(m, { square: i }), near); p.still = false; };
  /** One step of the head, as the line that burns says. */
  const head = async () => { const d = await get(`(d => d && { way: d.way, same: d.same, sign: d.sign, head: ${P}.D.now.head })(${P}.D.due)`); if (!d) return false; if (d.way) await sq('D', d.head + (d.way === '→' ? 1 : -1)); else await p.act(); await p.wait(.3); return true; };
  /** Takes plate i, and lays it into the line that is missing. m: D or S. */
  const plate = async (m, i) => { await use(await get(`${P}.${m}.spots.filter(s => /plate|shelf/.test(s.id))[${i}]?.id`)); await p.wait(.4); ok(`${m} holds plate ${i}`, await get(`${P}.${m}.held`) === i); await lineOf(m); ok(`${m} has plate ${i}`, await get(`${P}.${m}.laid`) === i); };
  const lineOf = async m => { await use(await get(`${P}.${m}.spots.find(s => /line|slot|place/.test(s.id))?.id`)); await p.wait(.5); };
  /** A sheet, from the first E to the last. With mistakes: a wrong piece first, wherever there is one, and once it is left and taken again. */
  const fill = async (sheet, id, done) => {
    const put = new Set(), bad = new Set(); let left = !wrong, shots = 0, n = 0;
    for (; n < 160 && !await get(done); n++) {
      const [ask, q, ids, late] = await get(`(e => e ? [e.dataset.ask ?? null, e.innerText, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => b.dataset.do.slice(6)), !!e.querySelector('[data-do=later]')] : [null, '', [], false])(document.querySelector('.exam-sheet'))`);
      if (!q) { if (n > 4 && !await get(`${P}.busy || ${P}.talking`)) await use(id); await quiet(); await p.wait(.4); continue; }
      let pick = null;
      if (ask === 'gap' && ids.length) { const plain = t => t.replace(/[^Ͱ-Ͽἀ-῿]/g, ''), g = sheet.parts.flatMap(x => Object.values(x.gaps ?? {})).find(x => plain(q).includes(plain(x.ask)) && x.choices.length >= ids.length), no = g?.choices.findIndex(c => !c.ok); if (g) { pick = `${g.choices.findIndex(c => c.ok)}`; if (wrong && !bad.has(g) && ids.includes(`${no}`)) { bad.add(g); pick = `${no}`; } } }
      if (ask === 'order' && ids.length) { const part = sheet.parts.find(x => x.ask === 'order' && x.steps.some(t => ids.includes(t.id))); pick = part?.steps.find(t => ids.includes(t.id))?.id; if (wrong && !bad.has(part) && part?.steps.filter(t => ids.includes(t.id)).length === 1 && part.wrong?.some(t => ids.includes(t.id))) { bad.add(part); pick = part.wrong.find(t => ids.includes(t.id)).id; } }
      if (pick !== null && late && !left && put.size > 1) { left = true; await p.key('KeyQ'); await p.wait(1.5); await quiet(); ok(`${id}: the draft is kept`, await get(`!!game.mem.drafts?.['${id}']`)); continue; }
      if (pick) { if (!put.has(ask)) await p.shot(`s-${id}-${++shots}-${ask}`); put.add(ask).add(pick); await p.click(`.exam-sheet [data-do="piece:${pick}"]`); }
      else { const tap = p.phone && await get(`['.lines li.bad[data-do]', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`); if (tap) await p.click(`.exam-sheet ${tap}`); else await p.key('KeyE'); }
      await p.wait(.55);
    }
    ok(`${id}: the sheet is written`, await get(done), `${n} rounds, asks ${await get(`document.querySelector('.exam-sheet')?.innerText.slice(0, 200) ?? 'nothing'`)}`); await quiet();
  };
  const again = async () => { await p.reload(); await p.begin(); await p.travel('k25/plateau'); await p.wait(1.5); };
  const YARD = { met: true, pavlos: 1, little: true, heardReady: true, heardFirst: true, heardWiped: true, heardGap: true, diary: { n: 1, text: '' } };
  const POST = { ...YARD, yes: true, strip: true, heardNames: true }, SHELF = { ...POST, xenia: 1, bba: true, today: true, lights: true, swapped: true, heardSemi: true, heardBoth: true };
  const WALL = { ...SHELF, shelves: 1, shelved: 3, on: { b: true, ab: true, aa: true } }, GATE = { ...WALL, first: true, diagonal: true, heardAway: true, june: 5, sheets: { pavlos: true } };
  const PRE = { start: {}, strip: { met: true, pavlos: 1, little: true }, post: POST, shelves: SHELF, wall: WALL, june: { ...WALL, first: true, diagonal: true, heardAway: true }, gate: way === 'fast' ? {} : GATE,
    july: { ...GATE, heardGate: true, heardDesk: true, opened: true, inner: true, chosen: true }, out: { ...GATE, heardGate: true, heardDesk: true, opened: true, inner: true, chosen: true, july: 3, sheets: { pavlos: true, xenia: true } } };
  const place = { strip: 'yard', shelves: 'shelves', wall: 'shelves', june: 'shelves', gate: 'gate', july: 'gate', out: 'gate', post: 'yard' }[from], m0 = { ...PRE[from], ...place ? { at: { n: 1, text: place } } : {} };
  await p.begin();
  await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/plateau'] ??= {}, ${JSON.stringify(m0)}); save.keep(); })()`);
  await p.travel('k25/plateau'); await p.wait(1);

  const lever = async (which, to) => { for (let i = 0; i < 3 && await get(`${P}.G.${which}`) !== to; i++) { await use(await get(`${P}.G.spots.find(s => s.id.includes('${which}'))?.id`)); await p.wait(.5); } ok(`${which}: ${to}`, await get(`${P}.G.${which}`) === to); };
  const trial = async () => { await use(await get(`${P}.G.spots.find(s => /try|trial/.test(s.id))?.id`)); await p.wait(1.5); };
  const flip = async i => { await use(await get(`${P}.W.spots.filter(s => !/lever/.test(s.id))[${i}]?.id`)); await p.wait(.4); }, wall = async () => { ok('the lever of the wall is seen', await get(`(o => { while (o.parent) o = o.parent; return o === ${P}.room.scene; })(${P}.W.lever.group)`)); await use(await get(`${P}.W.spots.find(s => /lever/.test(s.id))?.id`)); await p.wait(1); };
  const row = async (want, shot) => { for (let i = 0; i < want.length; i++) if (await get(`${P}.W.bits[${i}]`) !== want[i]) { await flip(i); await quiet(); } ok(`the row is ${want}`, await get(`${P}.W.bits`) === want); if (shot) await p.shot(shot); };
  const against = () => get(`(W => W.rows.length && [...W.words].map((_, i) => W.rows[i].bits[i] === '1' || W.rows[i].bits[i] === true ? '0' : '1').join(''))(${P}.W)`);

  const parts = {
    start: async () => {
      await p.shot('01-arrive'); await quiet(); await wants('αυλή του Αρχείου');
      await use('telescope'); await p.wait(1.5); await p.shot('02-telescope'); await quiet();
      await use('pavlos'); await quiet(); heard('μικρή λωρίδα'); await wants('Σβήσε το πρώτο a'); await p.shot('03-little');
      for (const i of wrong ? [1, 0] : [0, 1]) { p.still = true; await go(await at('small', { square: i }), .4); p.still = false; await p.act(); await p.wait(.7); }
      await quiet(); if (wrong) heard('πρώτα'); ok('the little strip is wiped', (await mem()).little); await wants('Στάσου');
    },
    strip: async () => {
      await sq('D', 1); await p.wait(1); await p.shot('04-tape'); await quiet(); await wants('μία πλάκα δεξιά');
      if (wrong) { await sq('D', 0); await p.wait(.5); await quiet(); await sq('D', 1); }
      for (let i = 0; i < 12 && !await get(`${P}.D.now.gap`); i++) { await head(); await quiet(); if (i === 1) { await p.shot('05-written'); await wants('φωτισμένη'); } }
      ok('it is stuck at the gap', await get(`!!${P}.D.now.gap`)); await quiet(); heard('λείπει'); await wants('Πιάσε μια πλακέτα'); await p.shot('06-gap');
      const on = async () => { for (let i = 0; i < 24 && await get(`${P}.walking && !${P}.D.now.halted`); i++) { if (await get(`${P}.D.now.steps`) === 0) await sq('D', 1); await head(); await read(); } };
      for (const i of wrong ? [0, 2, 1] : [1]) {
        await plate('D', i); await wants(''); await sq('D', await get(`${P}.D.now.head`)); await on(); await p.wait(.5); await p.shot(`07-plate-${i}`); await quiet();
        if (i !== 1) { await wants('Σήκωσε την πλακέτα'); if (i === 2) await again(); await lineOf('D'); await p.wait(.6); ok('the place is empty', await get(`${P}.D.laid`) === null); }
      }
      ok('ab is ΝΑΙ', (await mem()).yes); heard('ΝΑΙ'); await wants('aab'); await p.shot('08-lantern');
      await use('diary-lever'); await p.wait(3); await p.shot('09-aab'); await until('game.mem.strip'); await quiet(); heard('μηχανή Turing'); await wants('φυλάκιο');
    },
    post: async () => {
      await go({ x: 37.6, z: -1.4 }, 1); await p.wait(1.5); await quiet(); await wants('Ξένια'); await p.shot('10-post'); await use('xenia'); await quiet(); await wants('bba');
      await use('tray'); await until('game.mem.bba'); await quiet(); await p.shot('11-bba'); await wants('σημερινή'); await use('tray'); await p.wait(2); await p.shot('12-today'); await until('game.mem.today'); await quiet(); await wants('Σήκωσε');
      const lift = async () => { await lineOf('S'); await p.wait(.6); ok('the line is empty', await get(`${P}.S.laid`) === null); };
      await lift();
      for (const i of wrong ? [0, 2, 1] : [1]) { await plate('S', i); if (i) await wants('Τράβα τον μοχλό'); await use('post-lever'); await p.wait(2); await until(`!${P}.busy || ${P}.talking`, 60); await p.shot(`13-plate-${i}`); if (i === 1) { await p.read(); await until('game.mem.lights'); await p.wait(2); await p.shot('14-lights'); } await quiet(); if (i !== 1) await lift(); }
      ok('the lights are on', (await mem()).lights); await wants('Άλλαξε τις λάμπες'); await use(await get(`${P}.S.spots.find(s => /post|swap/.test(s.id))?.id`)); await p.wait(3); await until('game.mem.swapped'); await quiet(); await p.shot('15-swapped'); await wants('ράφια');
    },
    shelves: async () => {
      if (!(await mem()).heardBoth) for (const x of [29, 21]) { await go({ x, z: -.4 }, 1); await p.wait(1); await quiet(); }
      await p.shot('16-road'); await go({ x: -6, z: -6.5 }, .8); await go({ x: -7.4, z: -11.4 }, 1); await p.wait(1.5); await quiet(); await wants('Παύλο'); await use('pavlos'); await quiet(); await wants('0 από 3'); await p.shot('17-shelves');
      for (const [w, n, no] of [['b', 2, 3], ['ab', 4, 3], ['aa', 3, null]]) {
        await use('trolley'); await p.wait(.4); ok(`carries ${w}`, await get(`${P}.carries`) === w); await wants(w);
        if (wrong && no) { await use(`shelf-${no}`); await quiet(); ok('it is still in his beak', await get(`${P}.carries`) === w); }
        await use(`shelf-${n}`); await p.wait(.6);
      }
      ok('three are shelved', (await mem()).shelved === 3); await p.wait(2); await p.shot('18-wakes'); await quiet();
    },
    wall: async () => {
      await go(await get(`(w => ({ x: w.x, z: w.z + 2.2 }))(${P}.W.where('middle'))`), 1); await p.wait(2); await quiet(); await p.shot('19-wall'); await wants('λάμπα');
      const w = await against(); await row(w[0] + (await get(`${P}.W.bits`)).slice(1)); await quiet();
      if (wrong) { await wall(); await quiet(); await p.shot('20-same'); await wants('Γύρνα τη λάμπα'); await again(); await go(await get(`(w => ({ x: w.x, z: w.z + 2.2 }))(${P}.W.where('middle'))`), 1); await p.wait(1); }
      await row(w, '21-row'); await wants('Τράβα τον μοχλό του τοίχου'); await wall(); await p.wait(2); await p.shot('22-compare'); await until('game.mem.diagonal'); await quiet(); await wants('Πάρε το χαρτί από τον Παύλο');
    },
    june: async () => {
      await use('pavlos'); await quiet(); ok('june 1', (await mem()).june === 1); await wants('συμπληρώματα'); await wall(); await until('game.mem.june > 1'); await quiet(); await p.shot('23-lists');
      const w = await against(); if (wrong) { await row(w.slice(0, 2) + (w[2] === '1' ? '0' : '1') + w.slice(3)); await wall(); await quiet(); }
      await row(w, '24-missing'); await wall(); await until('game.mem.june > 2'); await quiet(); await wall(); await until('game.mem.june > 3'); await quiet(); await p.shot('25-two'); await wall(); await until('game.mem.june > 4'); await quiet(); await p.shot('26-union');
      await wants('Γράψε το θέμα'); await use('pavlos'); await quiet(); await fill(JUN26_3, 'pavlos', '!!game.mem.sheets?.pavlos'); await p.shot('27-after'); await wants('πύλη');
    },
    gate: async () => {
      await go({ x: -8, z: 0 }, 2); await go({ x: -25, z: 0 }, 1.5); await p.wait(1); await p.shot('30-gate'); await quiet(); await go(await get(`(a => ({ x: a.x + 1.7, z: a.z }))(${P}.G.where('desk'))`), .8); await p.wait(1.5); await quiet(); await wants('Βάλε τους δύο μοχλούς'); await p.shot('31-desk');
      if (wrong) { await lever('order', 'row'); await lever('stop', 'one'); await trial(); await until(`${P}.talking`, 60); await p.shot('32-row'); await quiet(); await wants('κόκκινο'); await lever('order', 'turns'); await lever('stop', 'both'); await trial(); await until(`${P}.talking`, 60); await quiet(); await wants('κόκκινο'); }
      await lever('order', 'turns'); await lever('stop', 'one'); await wants('δοκιμής'); await trial(); await p.shot('33-trial'); await until('game.mem.opened', 90); await read(); await p.wait(2); await p.shot('34-opens'); await quiet(); await p.wait(2); await quiet(); await wants('μέσα πόρτα');
      if (wrong) { await lever('stop', 'both'); await lever('stop', 'one'); await trial(); await until(`${P}.talking`, 60); await quiet(); await wants('κόκκινο'); await again(); }
      await lever('stop', 'both'); await trial(); await until('game.mem.inner', 90); await quiet(); await p.shot('35-inner'); await wants('χαρτί από την Ξένια');
    },
    july: async () => {
      await use('xenia'); await quiet(); ok('july 1', (await mem()).july === 1); await wants('τομή'); await lever('order', 'turns'); await lever('stop', 'both'); await p.shot('36-cap'); await trial(); await until('game.mem.july > 1', 90); await quiet(); await wants('ένωση');
      await lever('stop', 'one'); await trial(); await until('game.mem.july > 2', 90); await quiet(); await use('xenia'); await quiet(); await fill(JUL14_3, 'xenia', '!!game.mem.sheets?.xenia'); await p.shot('37-after');
    },
    out: async () => {
      if (way !== 'fast') { const i = await get(`${P}.room.lanterns.findIndex(l => l.x < -24)`); if (i >= 0) { await use(`lantern-${i}`); await p.wait(.8); await p.shot('38-lantern'); const l = await p.read(); if (l.ask) await p.choose(1); await quiet(); } }
      if (way !== 'fast') await wants('Πύργο'); await go({ x: -44, z: 0 }, 1); await p.shot('39-inside'); const e = await get(`${P}.room.exits.tower`); await p.go(e.x, e.z, { near: 1 }).catch(e => console.log(String(e.message).slice(0, 200))); await p.wait(3); await p.shot('40-tower'); ok('he is in the tower', (await p.state()).place === 'k25/tower', (await p.state()).place);
    }
  };
  let open = false;
  for (const [id, f] of Object.entries(parts)) { if (id === from) open = true; if (id === p.options.to) break; if (open) await f(); }
};

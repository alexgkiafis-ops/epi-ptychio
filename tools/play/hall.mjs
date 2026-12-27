/* Plays the hall (src/courses/k25/hall): in through the upper door, a paper, a seat, four pages written with the hands of a player, away in the middle and back, handed in,
   corrected, and the exam itself. Only notes stay shut in the menu. Run it after any change there.
     tools/turn.sh node tools/play.mjs tools/play/hall.mjs /tmp/hall [--phone] [--size=390x844] */
import { CLOSED, LINES } from '../../src/courses/k25/hall/lines.js';
import { mark } from '../../src/courses/k25/hall/papers/mark.js';
import { PAPERS } from '../../src/courses/k25/hall/papers/list.js';
import { ours } from '../../src/courses/k25/hall/papers/write.js';

export default async p => {
  const { ok, phone } = p, get = c => p.run(c), probe = 'game.place.probe';
  const goal = async () => (await p.state()).goal?.text ?? null, press = async id => { await p.click(`.hall-sheet [data-do="${id}"]`); await p.wait(.12); };
  const sheet = () => get(`!!${probe}.sheet`), kept = () => get(`JSON.parse(JSON.stringify(${probe}.draft?.kept ?? null))`);
  const wide = () => get(`(() => { const s = document.querySelector('.hall-sheet'), r = s.getBoundingClientRect(); return { out: [...s.querySelectorAll('button, p, .strip')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < r.left - 1 || b.right > r.right + 1); }).length, side: s.querySelector('.page').scrollWidth - s.querySelector('.page').clientWidth }; })()`);

  await p.travel('k25/hall'); await p.wait(1); await p.shot('01-landing');
  ok('the goal sends him to the desk', /έδρα/.test(await goal() ?? ''), await goal());
  await p.use('proctor'); await p.wait(1.2); await p.shot('02-invigilator'); await p.read();
  ok('and then to a paper', /φύλλο/.test(await goal()), await goal());
  await p.go(-.7, -5.2, { near: .25 }); await p.wait(.3); await p.shot('03-stack');
  ok('the panel says which paper it is', await get(`document.querySelector('.hall-stack')?.textContent.includes('Ιούνιος 2026')`));
  await p.use('stack-0'); const rules = await p.read(); ok('all the rules', rules.length === LINES.rules.length, rules.length);
  ok('now a seat', await goal() === 'Κάθισε σε μια άδεια θέση', await goal());
  await p.use('seat-4'); await p.read(); await p.until(`!!${probe}.sheet`, 10); await p.wait(.8); await p.shot('04-page-1a');
  if (!p.phone) await p.key('KeyN'); ok('the notebook stays shut while writing', await get("game.mode === 'play' && !game.ui.reading"));
  await p.key('Escape'); await p.wait(.3);
  ok('the card says why', await get("document.querySelector('[data-book=notes]:disabled small')?.textContent") === CLOSED);
  for (const page of ['books', 'progress']) {
    await p.click(`[data-book=${page}]`); await p.wait(.35);
    ok(page + ' opens, notes stay shut', await get(`!!document.querySelector('.book[data-tab="${page}"] [data-tab=notes]:disabled')`));
    await p.click('.book .shut'); await p.wait(.3);
  }
  await p.click('.pause .go'); await p.wait(.3);
  ok('nothing sticks out', (await wide()).out === 0 && (await wide()).side <= 1, JSON.stringify(await wide()));

  /* ---------- 1(α): a machine, by hand ---------- */
  await press('1α-θέση:0'); for (let i = 0; i < 2; i++) await press('circle');
  const arrow = async (a, u, b) => { if (!await get(`${probe}.sheet.view.pick === '${a}'`)) await press(`q:${a}`); await press(`arrow:${u}`); await press(`q:${b}`); };
  await arrow('q_0', 'b', 'q_1'); await press('final'); await arrow('q_1', 'b', 'q_1'); await press('final'); await arrow('q_1', 'a', 'q_0'); await p.wait(.6); await p.shot('05-machine');
  let k = await kept(); ok('the machine is written', k['1α-γλώσσα'].machine.moves.length === 3 && k['1α-γλώσσα'].machine.finals.length === 2, JSON.stringify(k['1α-γλώσσα'].machine));
  await press('use:regex'); for (const t of ['(', 'b', '∪', 'b', 'a', ')']) await press(`tile:${t}`); await p.shot('06-regex');

  /* ---------- 1(β): a proof ---------- */
  await press('part:1β'); await press('1β-θέση:0'); await p.wait(.3); await p.shot('07-proof-white');
  for (const id of ['dfa', 'same', 'arrows']) await press(`put:${id}`);
  await p.wait(.2); await p.shot('08-proof-gap'); await press('gap:arrows:0'); for (const id of ['path', 'odd', 'accept']) await press(`put:${id}`); await press('up:accept'); await press('put:end'); await p.shot('09-proof');
  k = await kept(); ok('the proof is in order', k['1β-απόδειξη'].map(c => c.id).join() === 'dfa,same,arrows,path,accept,odd,end', k['1β-απόδειξη'].map(c => c.id).join());

  /* ---------- Up, out, a new page in the browser, and on from another seat ---------- */
  if (phone) await press('leave'); else await p.key('KeyQ');
  await p.wait(.6); ok('Q stands up and keeps the paper', !await sheet() && await goal() === 'Κάθισε να συνεχίσεις, ή παράδωσε το φύλλο', await goal()); await p.shot('10-up');
  await p.reload(); await p.begin(); await p.travel('k25/hall'); await p.wait(.6);
  ok('after a reload the paper is still there', JSON.stringify(await kept()) === JSON.stringify(k) && await goal() === 'Κάθισε να συνεχίσεις, ή παράδωσε το φύλλο', await goal());
  await p.use('seat-40'); await p.read(); await p.until(`!!${probe}.sheet`, 10); await p.wait(.6);
  ok('it opens at the first page that is white', await get(`${probe}.sheet.view.at`) === 2, await get(`${probe}.sheet.view.at`));

  /* ---------- 2, 3, 4 ---------- */
  await press('2α-θέση:0'); for (const t of ['A', 'B']) await press(`tile:${t}`); await press('A:row'); for (const t of ['a', 'A', 'b', '|', 'ε']) await press(`tile:${t}`); await press('B:row'); for (const t of ['b', 'B', 'c']) await press(`tile:${t}`); await p.shot('11-grammar');
  await press('page:3'); await p.shot('12-question-3'); await press('stamp-3'); await p.shot('13-stamp'); ok('the stamp', (await kept())['stamp-3'] === true);
  await press('page:4'); await p.wait(.3); await p.shot('14-truth'); const said = { α: true, β: true, γ: true, δ: false, ε: true, στ: false, ζ: false, η: true, θ: false };
  for (const [i, v] of Object.entries(said)) await press(`${i}:${v}`); await p.shot('15-truth-said');
  if (!phone) { await p.key('KeyW'); await p.key('KeyD'); await p.key('KeyE'); await p.key('Digit1'); ok('the keys turn the pages', await get(`${probe}.sheet.view.at`) === 0); }
  k = await kept(); await press('leave'); await p.wait(.5);

  /* ---------- Handed in ---------- */
  await p.warp(0, -4.9, 180); await p.use('hand'); let q = await p.read(); ok('she says what is white, and asks', !!q.ask && q.some(l => /λευκ/.test(l.text)), JSON.stringify(q.map(l => l.text))); await p.shot('16-ask');
  await p.choose(1); await p.until(`!!${probe}.sheet`, 10); await p.wait(.8);
  const want = mark(PAPERS[0], k); const r = await get(`JSON.parse(JSON.stringify(${probe}.result))`); ok('the same points as the examiner gives in Node', r.points === want.points, `${r.points} of 100: ${r.parts.map(x => x.got).join(' ')}`);
  ok('the half-written expression is named as wrong', await get(`/δεν είναι σωστή/.test(document.querySelector('.hall-sheet').textContent)`));
  for (let i = 0; i < 7; i++) { await p.wait(.4); await p.shot(`17-corrected-${i + 1}`); const w = await wide(); ok(`page ${i + 1} fits`, w.out === 0 && w.side <= 1, JSON.stringify(w)); if (i < 6) { if (phone) await press('next'); else await p.key('KeyE'); } }
  if (phone) await press('next'); else await p.key('KeyE');
  await p.wait(1); await p.shot('18-verdict'); const v = await p.read(); ok('she says the points', v.some(l => l.text.includes(`${r.points}`.replace('.', ','))), JSON.stringify(v.map(l => l.text)));
  ok('the goal leads on', /Κ25/.test(await goal() ?? ''), await goal());
  const m = (await p.state()).memory; ok('it is remembered', m.done?.length === 1 && m.done[0].points === r.points && !m.draft.text, JSON.stringify(m.done));
  await p.use('read'); await p.until(`!!${probe}.sheet`, 5); await p.wait(.6); ok('and can be read again', await sheet()); await get(`document.querySelector('.hall-sheet [data-do=sum]').click()`); await p.wait(.5); await press('next'); await p.wait(.5);

  /* ---------- The exam itself ---------- */
  await p.travel('yard'); await get(`game.travel('k25/hall', { with: { exam: true, door: 'down' } }); 0`); await p.until('game.name === "k25/hall" && game.mode === "play"', 10); await p.wait(.6); await p.shot('19-exam'); await get(`game.place.probe.room.fill({ count: 7 }); 0`); await p.wait(.5); await p.warp(-3.5, -3.2, 0); await p.wait(.5); await p.shot('19-people');
  await p.use('proctor'); await p.read(); await p.go(.7, -5.2, { near: .2 }); await p.use('stack-2'); await p.read(); await p.warp(0, -3, 0); await p.use('seat-5'); await p.until(`!!${probe}.sheet`, 10); await p.wait(.6);
  await get(`Object.assign(${probe}.draft.kept, ${JSON.stringify(ours(PAPERS[2], 1))}); ${probe}.draft.secs = 7199; 0`); await press('page:2'); await p.wait(1.5); ok('she goes on talking while it is open', await sheet()); await p.shot('20-two-hours');
  ok('after two hours she says so', (await p.read()).some(l => /δύο ώρες/.test(l.text))); await press('page:1'); await p.shot('21-eight-states'); await press('leave'); await p.wait(.5);
  ok('full: hand it in', await goal() === 'Παράδωσε το φύλλο στην έδρα', await goal());
  await p.warp(0, -4.9, 180); await p.use('hand'); q = await p.read(); ok('nothing is white', !q.some(l => /λευκ/.test(l.text))); await p.choose(1); await p.until(`!!${probe}.sheet`, 10); await p.wait(.6); await p.shot('22-all-right');
  await press('sum'); await p.wait(.5); await p.shot('23-hundred'); await press('next'); await p.wait(.8); const end = await p.read(); ok('she says he has passed', end.some(l => l.text === 'Πέρασες την Κ25.'), JSON.stringify(end.map(l => l.text)));
  ok('grandma waits outside', await goal() === 'Βγες από την κάτω πόρτα: σε περιμένει η γιαγιά', await goal()); await p.wait(.5); await p.shot('24-passed');
};

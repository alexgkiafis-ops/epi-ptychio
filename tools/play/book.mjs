/* Plays the open book of the course (src/book/held.js): he sits down with it in the yard, reads, solves, looks things up, puts it away and takes it out again.
     tools/turn.sh node tools/play.mjs tools/play/book.mjs /tmp/book [--phone] [--size=390x844] [--only=pages]
   The pictures 01-title to 11-thema-3 and turn-80 to turn-340 are the same steps as those that were taken of the approved prototype, so that they can be laid beside each other.
   --only=pages: no more than those. */
export default async p => {
  const { ok } = p, phone = p.options.phone !== undefined;
  /** Real time: what a style sheet moves does not wait for the clock of the game. */
  const real = ms => p.run(`new Promise(r => (window.clock?.real.after ?? setTimeout)(r, ${ms}))`);
  /** Something inside the book. f(root, …args) runs with its shadow root. */
  const book = (f, ...args) => p.run(`(${f})(document.querySelector('.held.on')?.shadowRoot, ...${JSON.stringify(args)})`);
  const mid = (q, n = 0, text = '') => book((r, q, n, text) => { const e = [...r.querySelectorAll(q)].filter(e => (!text || e.textContent.trim() === text) && e.getClientRects().length).at(n); if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, q, n, text);
  const press = async (q, n, text) => { const at = await mid(q, n, text); ok(`there to press: ${q}${text ? ` «${text}»` : ''}`, !!at); if (at) await p.click(at); };
  const state = () => book(r => r && { nums: [...r.querySelectorAll('#spread .leaf')].map(l => +l.dataset.page).join('-'), pos: r.querySelector('#position').textContent, top: [...r.querySelectorAll('#spread .scroll')].map(s => Math.round(s.scrollTop)), mark: r.querySelector('#mark').classList.contains('active'), back: !r.querySelector('#back').disabled, drawer: r.querySelector('#drawer').open, on: r.host.classList.contains('on') });
  const nums = async () => (await state())?.nums, kept = () => p.run(`import('/src/book/keep.js').then(m => m.keep.at())`);
  const there = async () => { await p.until(`document.getElementById('ui').dataset.lap === 'open'`, 40); await p.wait(.4); await real(500); };
  const away = async () => { await p.until(`!document.getElementById('ui').dataset.lap && game.mode === 'play'`, 20); await p.wait(.4); await real(200); };
  const open = async () => { if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await there(); };
  const shut = async () => { if (phone) await press('#exit'); else await p.key('KeyB'); await away(); };
  /** A page by its number, as one types it. */
  const go = async n => { await press('#position'); await real(100); await book(r => r.querySelector('#panel input').select()); await p.type(String(n)); await press('#panel .begin'); await real(700); };
  const snap = async name => { await real(500); await p.shot(name); };
  const two = !(await p.run(`matchMedia('(max-width: 1749px), (max-height: 549px)').matches`)), at = n => two ? `${n - (n - 1) % 2}-${n - (n - 1) % 2 + 1}` : `${n}`;

  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => { m.takeBag(game); return 0; })`); await p.wait(1);

  const inert = await p.run(() => [...document.getElementById('ui').children].filter(e => e.inert).map(e => e.className));

  /* ---------- The same steps as in the prototype ---------- */
  await p.run(() => { window.menus = 0; new MutationObserver(() => { if (document.getElementById('ui').dataset.screen === 'menu') window.menus++; }).observe(document.getElementById('ui'), { attributes: true }); });
  await open(); ok('the first time it opens at its title', await nums() === at(1), await nums()); ok('and no menu came on the way', await p.run('menus') === 0);
  const r = await book(r => { const s = r.querySelector('#spread').getBoundingClientRect(), hidden = [...document.getElementById('ui').children].filter(e => e !== r.host && !e.matches('.hud') && getComputedStyle(e).opacity !== '0' && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none').map(e => e.className || e.id); return { rect: [s.left, s.top, s.width, s.height].map(v => +v.toFixed(2)), hidden, mode: game.mode }; });
  console.log(JSON.stringify(r)); ok('only the book and the heads-up display are in front of the world', !r.hidden.length && r.mode === 'read', `${r.hidden} ${r.mode}`);
  await snap('01-title');
  await press('#tabs button', 2); await snap('02-thema-1'); ok('«Θέμα 1» is page 373', (await nums()).startsWith('373'), await nums());
  await go(377); await press('#spread button', 0, 'a'); await press('#spread button', 0, 'Ένα βήμα'); await real(900);
  ok('a machine takes a letter and a step', await book(r => [...r.querySelectorAll('.run .tape b')].some(b => b.matches('.at, .read')))); await book(r => r.querySelectorAll('.scroll').forEach(s => { s.scrollTop = 0; })); await snap('03-machine');
  await go(422); await press('.hint summary'); await press('.solution summary'); await snap('04-solution');
  ok('a hint and a solution open', await book(r => r.querySelectorAll('.hint[open], .solution[open]').length >= 2));
  await press('#mark'); await snap('05-marked'); ok('the ribbon is on', (await state()).mark);
  await press('#index'); await snap('06-index'); ok('and it stands on top of the chapters', await book(r => /^Σελιδοδείκτες/.test(r.querySelector('#panel').textContent.trim()))); await press('.bar button');
  if (phone) await press('#search'); else await p.key('KeyF'); await p.type('άντληση'); await snap('07-search'); ok('it finds a word', await book(r => r.querySelectorAll('.matches .entry').length >= 3)); await press('.bar button');
  await press('#tabs button', -1); await snap('08-exams'); ok('«Διαγωνίσματα» is page 2289', (await nums()).startsWith('2289'), await nums());
  await go(1201); await snap('09-any'); await go(2421); await snap('10-lexicon'); ok('the glossary is page 2421', (await nums()).startsWith('2421'), await nums()); await go(1563); await snap('11-thema-3');
  await go(377); await real(500); await press('#next');
  if (!phone) for (const t of [80, 150, 200, 280, 340]) { await p.run(t => { for (const a of document.querySelector('.held').shadowRoot.getAnimations()) { a.pause(); a.currentTime = t; } }, t); await p.shot(`turn-${t}`); }
  await p.run(() => { for (const a of document.querySelector('.held').shadowRoot.getAnimations()) a.finish(); }); await real(300); ok('the leaf went over', await nums() === at(two ? 379 : 378), await nums()); ok('and nothing of it is left', await book(r => !r.querySelector('#turning')));
  if (p.options.only === 'pages') return;

  /* ---------- What he writes and solves ---------- */
  await go(377); await press('.run', 0); const on = await nums();
  if (!phone) { for (const k of ['KeyA', 'KeyB']) await p.key(k); await real(200); const word = await book(r => r.querySelector('.run .tape').textContent); ok('a and b are letters of his word while he writes on a machine', word.includes('ab') && await nums() === on && !!(await state()).on, word); }
  await press('.run .go'); await p.wait(6); await real(400); const said = await book(r => r.querySelector('.run .said').textContent); ok('it reads the word and says what came of it', /ΝΑΙ|ΟΧΙ/.test(said), said); await snap('12-run');
  /* The first problem of the chapter: in which circle does each word end? What is right the chapter knows. */
  const spec = await p.run(async () => (await (await import('/src/book/library.js')).load('automata')).pieces['run-four'] ?? null), problem = '[data-live="run-four"]';
  const answer = async list => { for (const [i, box] of list.entries()) { const at = await book((r, q, i, box) => { const e = [...r.querySelectorAll(`${q} .answer fieldset`)][i].querySelectorAll('.option')[box]; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + 14, b.top + b.height / 2]; }, problem, i, box); await p.click(at); } await press(`${problem} button`, 0, 'Έλεγξε'); await real(500); };
  await go(422); await answer(spec.right[0].map((b, i) => i ? b : (b + 1) % 3)); ok('a wrong answer does not count, nor the solution that he has opened before', await p.run(`import('/src/book/keep.js').then(m => m.keep.solved('automata', 'run-four'))`) === 1);
  await answer(spec.right[0]); ok('a problem is answered right', await p.run(`import('/src/book/keep.js').then(m => m.keep.solved('automata', 'run-four'))`) === 2, await book((r, q) => r.querySelector(`${q} .result`)?.textContent ?? '', problem));
  await press(`${problem} .hint summary`); await press(`${problem} .solution summary`); await snap('13-solved');
  await go(1); await go(422); ok('and the page still says so when he comes back', await book((r, q) => r.querySelector(q)?.dataset.done !== undefined, problem));

  /* ---------- Back, links, a page that was scrolled ---------- */
  await go(two ? 373 : 374); await press('.sections a', 1); await real(700); const linked = await nums(); ok('a line of the contents leads to its page', linked === at(380), linked);
  await press('#back'); await real(700); ok('«Πίσω» goes back', await nums() === at(374), await nums());
  await press('#index'); await press('#panel .entry', 0); await real(700); ok('the ribbon is found again', await nums() === at(two ? 421 : 422) && (await state()).mark, await nums());

  /* ---------- What counts as read: a page whose end he has seen for six seconds, and a section when all of its pages are. The menu and the notebook count by that ---------- */
  const down = () => book(r => r.querySelectorAll('.scroll').forEach(s => { s.scrollTop = 9999; })).then(() => real(300)), read = () => p.run(`import('/src/book/keep.js').then(m => [...m.keep.read('exam')].join())`);
  await go(21); const more = await book(r => r.querySelector('.leaf[data-page="21"]').classList.contains('more')); await p.wait(7); ok(more ? 'a page that goes on below is not read yet' : 'a page that is seen whole is read', await p.run(`import('/src/book/keep.js').then(m => m.keep.turned('exam#time'))`) === !more);
  await down(); await p.wait(7); if (!two) { ok('nor a section with one page of two', await read() === ''); await go(22); await down(); await p.wait(7); }
  ok('a section of two pages is read when both of them are', await read() === 'time', await read());
  await go(4); ok('and the contents of the chapter have a tick there', await book(r => r.querySelectorAll('.sections a.seen').length === 1));
  if (phone) { const was = await nums(), s = await book(r => { const b = r.querySelector('#spread').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }); await p.drag([s[0] + s[2] * .8, s[1] + s[3] * .82], [s[0] + s[2] * .2, s[1] + s[3] * .82]); await real(1500); ok('a finger pushes the page aside', await nums() === at(+was + 1), await nums()); }
  else { await p.key('ArrowRight'); await real(500); await p.key('KeyE'); await real(500); await p.key('ArrowLeft'); await real(500); await p.key('KeyQ'); await real(500); ok('→ E ← Q turn', await nums() === at(3), await nums()); }

  /* ---------- He puts it away and takes it out again ---------- */
  await go(422); await book(r => { r.querySelector('.leaf[data-page="422"] .scroll').scrollTop = 90; }); await real(1200); const was = await state();
  await shut(); ok('he stands in the game again, and everything of it is there', !(await p.run(before => [...document.querySelectorAll('.held, .lap-skip'), ...[...document.getElementById('ui').children].filter(e => e.inert && !before.includes(e.className))].map(e => e.className).join(' | '), inert)), inert.join()); await p.shot('14-stands');
  await open(); let now = await state(); ok('the very page, as far down as it was, and «Πίσω» still leads back', now.nums === was.nums && now.top.join() === was.top.join() && now.back, `${JSON.stringify(now)}, was ${JSON.stringify(was)}`);
  await p.run('history.back()'); await away(); ok('the back button of a phone puts it away too', await p.run(`game.mode === 'play' && !document.querySelector('.held')`));
  const place = await kept(); await p.reload(); await p.click('.title .go'); await p.until(`game.mode === 'play'`, 30); await p.wait(1);
  await open(); now = await state(); ok('and the page is there after the game was loaded anew', now.nums === was.nums && now.mark, `${now.nums}, was ${was.nums} (${place})`);
  await shut();

  /* ---------- No waiting: any of the keys goes to the end, and the others do nothing ---------- */
  if (!phone) for (const key of ['Escape', 'Enter', 'Space', 'KeyB']) {
    await p.key('KeyB'); await p.key('KeyW'); await p.key('KeyM'); ok(`${key}: not there yet, and W and M do nothing`, await p.run(`document.getElementById('ui').dataset.lap === 'comes'`)); await p.key(key); await p.wait(.2); await there(); ok(`${key} is at the pages at once`, (await state())?.nums === was.nums);
    await p.key('Escape'); await away();
  }
  if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await p.wait(.1); await p.click('.lap-skip'); await there(); ok('and so does «Παράλειψη ›»', (await state())?.nums === was.nums); await shut();
  /* Anywhere on the picture, where a tap makes no click, and also over what will be a button of the book: the press that skips presses nothing on the page. */
  for (const spot of [[.5, .3], [.5, .5]]) {
    if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await p.wait(.1); ok('he has just begun', await p.run(`document.getElementById('ui').dataset.lap === 'comes'`));
    const w = await p.run('[innerWidth, innerHeight]'); await p.click([w[0] * spot[0], w[1] * spot[1]]); await p.wait(.1); await there(); now = await state(); ok('a press on the picture is at the pages at once, and presses nothing there', now?.nums === was.nums && !now.drawer, JSON.stringify(now));
    if (phone) await press('#exit'); else await p.key('KeyB'); await p.click([w[0] * spot[0], w[1] * spot[1]]); await away(); ok('and on the way back at his feet', await p.run(`game.mode === 'play'`));
  }

  /* ---------- One of grandma's manuals: a book of its own (src/ui/reader.js) ---------- */
  await p.run(`import('/src/ui/books.js').then(m => { m.openBook(game, 'automaton'); return 0; })`); await p.until(`!!document.querySelector('.reader.on .page')`, 20); await real(500); await p.shot('15-manual');
  await p.click('.reader .shut'); await p.wait(.5); ok('a manual opens and shuts as before', await p.run(`game.mode === 'play' && !document.querySelector('.reader.on')`), await p.run('game.mode'));
};

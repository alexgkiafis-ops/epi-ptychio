/* Plays the open book that the pigeon holds (src/ui/folio.js): the book of the course (src/book/held.js) and one of grandma's manuals (src/ui/reader.js).
     tools/turn.sh node tools/play.mjs tools/play/book.mjs /tmp/book [--phone] [--size=390x844] [--station=coast/gate] [--manual=automaton]
   It looks at what the owner asked for: the world stays in sight round it, the pages turn and do not scroll, the letters are large and the lines short, and
   everything that worked on the sheet still works in it, the printer included. Pictures: 1-open, 2-turned, 3-machine, 4-hint, 5-contents, 6-search, 7-dark, 8-manual. */
export default async p => {
  const { ok } = p, phone = p.options.phone !== undefined, station = p.options.station ?? 'coast/gate', manual = p.options.manual ?? 'automaton';
  /** Real time: what a style sheet moves does not wait for the clock of the game. */
  const real = ms => p.run(`new Promise(r => (window.clock?.real.after ?? setTimeout)(r, ${ms}))`);
  const book = () => p.run(() => { const f = document.querySelector('.folio.on'); return f && { pages: +f.dataset.pages, nums: [...f.querySelectorAll('.folio-low b')].map(b => b.textContent).filter(Boolean).join('|'), of: +[...f.querySelectorAll('.folio-low small')].map(e => e.textContent).join('').replace(/\D/g, ''), head: [...f.querySelectorAll('.folio-top span')].map(b => b.textContent), tab: f.querySelector('.folio-tabs .on')?.dataset.tab ?? null, ribbon: f.querySelector('.folio-ribbon.away')?.textContent ?? null, theme: f.dataset.theme ?? '', id: f.querySelector('.folio-flow>*')?.dataset.id ?? null }; });
  const first = async () => (await book()).nums.split('|')[0];
  const kept = () => p.run(`import('/src/book/keep.js').then(m => m.keep.at())`);
  const there = async (what = '.folio .chapter, .folio .contents, .folio .page') => { await p.until(`!!document.querySelector(${JSON.stringify(what)}) && !document.querySelector('.folio-wait:not([hidden])') && document.getElementById('ui').dataset.lap !== 'comes'`, 30); await real(700); await p.wait(.3); };
  /** The middle of the n-th thing of this kind that is whole on the pages in sight. */
  const seen = (sel, n = 0) => p.run((sel, n) => { const l = document.querySelector('.folio-leaves').getBoundingClientRect(), r = [...document.querySelectorAll(sel)].map(e => e.getBoundingClientRect()).filter(r => r.width && r.left >= l.left && r.right <= l.right && r.top >= l.top && r.bottom <= l.bottom)[n]; return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, sel, n);
  const press = async (sel, n) => { const at = await seen(sel, n); ok(`in sight: ${sel}`, !!at); if (at) await p.click(at); };
  const turn = async (way = 1) => { const b = `.folio-low.l .folio-turn.${way > 0 ? 'next' : 'back'}`; if (await p.run(b => document.querySelector(b).disabled, b)) return false; if (phone) await p.click(b); else await p.key(way > 0 ? 'KeyE' : 'KeyQ'); await real(600); return true; };
  const until = async (sel, most = 14) => { for (let i = 0; i < most && !await seen(sel) && await turn(); i++); return seen(sel); };

  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => { m.takeBag(game); return 0; })`); await p.wait(1);
  /* B, the first time in a place: the chapter for what he has before him. In the yard that is the first one. */
  if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await there('.folio .chapter'); ok('B opens the chapter that belongs to where he is', (await book()).id === 'exam', (await book()).id);
  await p.click('.folio-out'); await real(500); await p.wait(.6);

  /* ---------- He takes it out and sits down with it (src/book/lap.js): the pages in his lap, and the world round them ---------- */
  await p.run(`import('/src/book/ingame.js').then(m => { m.openAt(game, '${station}'); return 0; })`); await there('.folio .chapter');
  const g = await p.run(() => {
    const r = q => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, text = [...document.querySelectorAll('.folio-flow p')].find(e => e.innerText.length > 200 && !e.closest('.head, .try, li')), range = document.createRange(); range.selectNodeContents(text);
    /* How many letters a full line holds: the width of the page in letters as wide as those of this paragraph are on average. */
    const one = Object.assign(document.createElement('span'), { textContent: text.innerText }); one.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden'; text.append(one); const wide = one.getBoundingClientRect().width / text.innerText.length; one.remove();
    const others = [...document.getElementById('ui').children].filter(e => !e.matches('.folio') && getComputedStyle(e).opacity !== '0' && e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden').map(e => e.className || e.id);
    return { screen: [innerWidth, innerHeight], book: r('.folio-book'), sheet: r('.folio-sheet'), font: parseFloat(getComputedStyle(text).fontSize), letters: Math.round(document.querySelector('.folio-sheet').getBoundingClientRect().width / wide * 10) / 10, others, wings: document.querySelectorAll('.folio-wing svg').length, mode: game.mode };
  });
  const [w, h] = g.screen, [l, t, r, b] = g.book, low = h <= 480;
  console.log(JSON.stringify(g));
  ok('the letters are 17 pixels or more', g.font >= 17, g.font);
  ok(`a full line holds ${phone && !low ? '40' : '45'} to 65 letters`, g.letters >= (phone && !low ? 40 : 45) && g.letters <= 65, g.letters);
  if (!phone) { ok('two pages side by side', (await book()).pages === 2); ok('a sixth of the width is world at each side', l >= w / 6 - .5 && w - r >= w / 6 - .5, `${l} and ${w - r} of ${w}`); ok('a strip of the world above and below', t >= 16 && h - b >= 16, `${t}, ${h - b}`); }
  else { ok('one page', (await book()).pages === 1); if (low) ok('held flat: the world at both sides', l >= 60 && w - r >= 60, `${l}, ${w - r}`); else ok('held upright: the world above it', t >= h * .1, `${t} of ${h}`); }
  ok('nothing else of the game lies on the picture', !g.others.length, g.others.join()); ok('no drawn wing lies on it', g.wings === 0); ok('the game stands still behind it, and without its menu', g.mode === 'read', g.mode);
  await p.shot('1-open');

  /* ---------- Pages that turn ---------- */
  const start = await first(), all = (await book()).of; ok('the chapter is many pages, and it begins on the first', start === '1' && all > 20, `${start} of ${all}`);
  await turn(); const second = await first(); ok('the next pages', +second === (phone ? 2 : 3), second);
  await turn(-1); ok('and back', await first() === '1', await first());
  const deep = await p.run(() => { const s = document.querySelector('.folio-sheet').getBoundingClientRect(), out = []; for (const e of document.querySelectorAll('.folio-flow *')) { const r = e.getBoundingClientRect(); if (r.height && r.bottom > s.bottom + 3 && !e.closest('.table, .stage, details:not([open])>:not(summary)')) out.push(`${e.tagName}.${e.className.baseVal ?? e.className} ${Math.round(r.bottom - s.bottom)}`); } return out; });
  ok('nothing hangs out below a page, so nothing has to scroll', !deep.length && await p.run(() => document.scrollingElement.scrollTop === 0 && document.querySelector('.folio-leaves').scrollTop === 0), deep.slice(0, 5).join(', '));
  const box = await p.run(() => { const r = document.querySelector('.folio-leaves').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  await p.click([box[0] + box[2] - 5, box[1] + box[3] / 2]); await real(600); ok('a press on the outer edge of a page turns it', await first() === second, await first());
  if (!phone) {
    await p.key('ArrowLeft'); await real(600); await p.key('KeyD'); await real(600); await p.key('KeyA'); await real(600); ok('← D A', await first() === '1', await first());
    await p.click([box[0] + box[2] + (w - box[0] - box[2]) / 2, h / 2]); await real(600); ok('a press beside the book turns it', await first() === second, await first());
    await p.page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: w / 2, y: h / 2, deltaX: 0, deltaY: -120 }); await real(600); ok('the wheel turns it back', await first() === '1', await first());
  } else {
    await p.drag([box[0] + box[2] * .3, box[1] + box[3] * .6], [box[0] + box[2] * .8, box[1] + box[3] * .6]); await real(700); ok('a finger pushes it back', await first() === '1', await first());
  }
  await turn(); await p.shot('2-turned');
  const whole = await p.run(() => { const l = document.querySelector('.folio-leaves').getBoundingClientRect(), page = document.querySelector('.folio-sheet').getBoundingClientRect().height, cut = []; for (const e of document.querySelectorAll('.folio-flow :is(.def, .try, .problem, .draw, figure, table, .example, .counter, .mistake)')) { const r = e.getClientRects(); if (r.length > 1 && [...r].reduce((n, x) => n + x.height, 0) < page * .95) cut.push(e.className + (e.id ? '#' + e.id : '')); } return cut; });
  ok('no box, figure, table or problem that fits on a page is cut in two', !whole.length, whole.slice(0, 6).join(', '));

  /* ---------- What works on the page ---------- */
  if (await until('.folio .draw .run .keys button')) {
    await press('.folio .draw .run .keys button'); await real(200); const at = await first();
    if (!phone) { await p.key('KeyA'); await p.key('KeyB'); await real(200); ok('its letters are its own while he writes on it', await first() === at, await first()); }
    await press('.folio .draw .run .keys .go'); await real(300); await p.wait(5); await real(300);
    const said = await p.run(() => [...document.querySelectorAll('.folio .draw .run .said')].map(s => s.innerText).find(t => /ΝΑΙ|ΟΧΙ/.test(t)) ?? ''); ok('a machine reads the word step by step', /ΝΑΙ|ΟΧΙ/.test(said), said); await p.shot('3-machine');
  } else ok('a machine that runs is near the beginning', false);
  if (await until('.folio .try summary')) {
    await p.run(() => { const l = document.querySelector('.folio-leaves').getBoundingClientRect(); [...document.querySelectorAll('.folio .try summary')].find(s => { const r = s.getBoundingClientRect(); return r.left >= l.left && r.right <= l.right; }).closest('.try').dataset.mine = ''; });
    await press('.folio [data-mine] summary'); await real(400); await p.wait(.3);
    ok('a hint opens, and it is in sight', await p.run(() => { const d = document.querySelector('.folio [data-mine] details[open]'), l = document.querySelector('.folio-leaves').getBoundingClientRect(), r = d?.getClientRects()[0]; return !!r && r.left >= l.left - 2 && r.left < l.right; })); await p.shot('4-hint');
    ok('a question can be answered', await p.run(() => document.querySelectorAll('.folio [data-mine] .answer :is(button, input)').length > 0));
  } else ok('a question is near the beginning', false);

  /* ---------- The tabs, a word, the ribbon ---------- */
  const was = await book(), place = await kept();
  await p.click('.folio-tabs [data-tab=""]'); await there('.folio .contents'); let now = await book();
  ok('the contents, with what he has read and solved', now.tab === '' && await p.run(() => /διαβάστηκε:/.test(document.querySelector('.folio .legend').innerText) && /λυμένα προβλήματα:/.test(document.querySelector('.folio .legend').innerText)));
  ok('the ribbon stays where he was reading', /Είχες μείνει στο/.test(now.ribbon ?? ''), now.ribbon); await p.shot('5-contents');
  await p.click('.folio-tabs [data-tab="part-2"]'); await real(700); ok('a tab opens its part', await p.run(() => { const l = document.querySelector('.folio-leaves').getBoundingClientRect(), r = document.querySelectorAll('.folio .part')[2].getClientRects()[0]; return r.left >= l.left && r.left < l.right; }));
  await p.click('.folio-tabs [data-tab="find"]'); await real(500); await p.type('κανον'); await real(700); const found = await p.run(() => document.querySelectorAll('.folio .search li a').length); ok('it looks for a word', found > 3, found); await p.shot('6-search');
  if (phone) await p.click('.folio .search li a'); else await p.key('Enter'); await there('.folio .chapter'); now = await book(); ok('and opens the page of that word', !!now.id && now.id !== was.id && now.tab !== '', `${now.id}, ${now.head.join(' | ')}`);
  await p.click('.folio-ribbon.away'); await there('.folio .chapter'); now = await book(); ok('a press on the ribbon goes back to the very page', now.id === was.id && now.nums === was.nums && now.ribbon === null, `${now.id} ${now.nums}, was ${was.id} ${was.nums}`);
  await p.click('.folio-tabs [data-tab="lamp"]'); await real(300); ok('dark paper', (await book()).theme === 'dark'); await p.shot('7-dark');
  await p.click('.folio-tabs [data-tab="lamp"]'); await real(200); ok('and light again', (await book()).theme === 'light');

  /* ---------- On paper: a plain sheet beside the game, and nothing but that ---------- */
  await p.run(() => window.dispatchEvent(new Event('beforeprint'))); await p.page.send('Emulation.setEmulatedMedia', { media: 'print' }); await real(200);
  const paper = await p.run(() => ({ shown: [...document.body.children].filter(e => getComputedStyle(e).display !== 'none').map(e => e.className || e.id || e.tagName), chapter: document.querySelector('.for-paper .chapter')?.dataset.id, solutions: getComputedStyle(document.querySelector('.for-paper .solutions') ?? document.body).display, pressed: [...document.querySelectorAll('.for-paper button')].filter(b => getComputedStyle(b).display !== 'none').length }));
  ok('the printer gets the chapter he reads, with its solutions at the end, and nothing of the game', paper.shown.join() === 'vivlio-in for-paper' && paper.chapter === was.id && paper.solutions === 'block' && !paper.pressed, JSON.stringify(paper));
  await p.page.send('Emulation.setEmulatedMedia', { media: '' }); await p.run(() => window.dispatchEvent(new Event('afterprint'))); ok('and afterwards the sheet is gone', await p.run(`!document.querySelector('.for-paper')`));

  /* ---------- After the last page of a chapter comes the next one ---------- */
  await p.run(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'End', bubbles: true })); }); await real(700); now = await book();
  ok('End is its last page', +now.nums.split('|').at(-1) === now.of || +now.nums.split('|')[0] === now.of, `${now.nums} of ${now.of}`);
  await turn(); await there('.folio .chapter'); const next = await book(); ok('then the next chapter, from its first page', next.id !== now.id && next.nums.startsWith('1'), `${now.id} → ${next.id}, ${next.nums}`);
  await turn(-1); await there('.folio .chapter'); const again = await book(); ok('and back before it: the last page of the one before', again.id === now.id && again.nums === now.nums, `${again.id} ${again.nums}`);

  /* ---------- He puts it away, and takes it out again: the very page ---------- */
  await p.click('.folio-out'); await real(500); await p.wait(.6);
  if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await there('.folio .chapter'); now = await book();
  ok('in the yard again B opens the chapter of the yard, and the ribbon is where he was', now.id === 'exam' && /Είχες μείνει στο/.test(now.ribbon ?? ''), `${now.id}, ${now.ribbon}`);
  for (let i = 0; i < 3; i++) await turn();
  await p.wait(1.5); const left = await book(), written = await kept();
  if (phone) await p.click('.folio-out'); else await p.key('KeyB'); await real(500); await p.wait(.6);
  ok('B, or «Κλείσε», puts it away and he plays on', !(await book()) && await p.run(`game.mode === 'play' && !document.querySelector('.folio')`), await p.run(`[game.mode, !!document.querySelector('.folio')].join()`));
  ok('everything of the game is there again', await p.run(() => document.getElementById('ui').dataset.reader === undefined && [...document.getElementById('ui').children].every(e => !e.inert || e.hidden || e.id === 'curtain' || getComputedStyle(e).display === 'none')));
  if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await there('.folio .chapter'); now = await book();
  ok('the very page again', now.id === left.id && now.nums === left.nums, `${now.id} ${now.nums}, was ${left.id} ${left.nums} (${written})`);
  await p.run(`history.back()`); await real(500); await p.wait(.6); ok('the back button of a phone puts it away too', !(await book()) && await p.run(`game.mode === 'play'`));
  await p.reload(); await p.click('.title .go'); await p.until(`game.mode === 'play'`, 30); await p.wait(1);
  if (phone) await p.click('.tomekey'); else await p.key('KeyB'); await there('.folio .chapter'); now = await book();
  ok('and after the page was loaded anew', now.id === left.id && now.nums === left.nums, `${now.id} ${now.nums}, was ${left.id} ${left.nums}`);
  await p.click('.folio-out'); await real(500); await p.wait(.6);

  /* ---------- One of grandma's manuals: the same book ---------- */
  await p.run(`import('/src/ui/books.js').then(m => { m.openBook(game, '${manual}'); return 0; })`); await there('.folio .page');
  const m = await book(); ok('a manual lies in the same open book', m.pages === (phone ? 1 : 2) && m.of >= 4 && !!m.head[0], JSON.stringify(m)); await p.shot('8-manual');
  await turn(); await turn(); const mid = await first(); await p.click('.folio-out'); await real(500); await p.wait(.6); ok('Esc goes straight back to the game', await p.run(`game.mode === 'play' && !document.querySelector('.folio')`));
  await p.run(`import('/src/ui/books.js').then(m => { m.openBook(game, '${manual}'); return 0; })`); await there('.folio .page'); ok('and it opens where it was left', await first() === mid, `${await first()} / ${mid}`);
  if (await until('.folio .tryout .keys-of button', 6)) { await press('.folio .tryout .keys-of button'); await press('.folio .tryout .keys-of .try'); await real(300); await p.wait(9); await real(300); const said = await p.run(() => [...document.querySelectorAll('.folio .tryout .said')].map(s => s.innerText).join(' ')); ok('its machine reads a word, and says what came of it', /ΝΑΙ|ΟΧΙ/.test(said), said); }
};

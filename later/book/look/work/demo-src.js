/* Only for the sample: it makes the pieces of look/index.html work, so that their looks can be seen in every state. The book itself is made
   by src/book. The automata are drawn by the real src/ui/drawing.js. */
import { createDrawing } from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/ui/drawing.js';
import { maths } from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/ui/maths.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const ask = new URLSearchParams(location.search), root = document.documentElement;
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

/* ---------- theme, and the sheet inside the game ---------- */
if (ask.has('dark')) root.dataset.theme = 'dark';
if (ask.has('light')) root.dataset.theme = 'light';
let book = document.body;
if (ask.has('game')) {
  const desk = document.createElement('div'), sheet = document.createElement('div');
  desk.className = 'vivlio-desk'; sheet.className = 'vivlio in-game';
  for (const n of [...document.body.childNodes]) if (n.nodeName !== 'SCRIPT') sheet.append(n);
  document.body.className = 'in-the-game'; desk.append(sheet); document.body.append(desk); book = sheet;
  /* the window of the game: the picture stands still behind, and 1rem follows the window as in src/ui/style.css */
  const s = document.createElement('style');
  s.textContent = 'html{font-size:clamp(14px,min(1.17vw,2.08vh),28px);height:100%;background:#1c1208}body.in-the-game{height:100%;overflow:hidden;position:relative}';
  document.head.append(s);
  const back = document.createElement('button');
  back.className = 'to-game'; back.type = 'button'; back.innerHTML = '<kbd>Esc</kbd><span>Πίσω στο παιχνίδι</span>';
  $('.running .theme').before(back);
}
const scroller = ask.has('game') ? $('.vivlio-desk') : window, top = () => ask.has('game') ? scroller.scrollTop : scrollY;
$('.theme')?.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
});

/* ---------- where am I ---------- */
const heads = $$('.chapter > section[id]').filter(s => $('h2', s)), links = $$('.sections a'), line = $('.read-line'), thumb = $('.thumb');
let last = 0, waiting = false;
function where() {
  waiting = false;
  const y = top(), tall = (ask.has('game') ? scroller.scrollHeight - scroller.clientHeight : document.documentElement.scrollHeight - innerHeight) || 1;
  line?.style.setProperty('--read', Math.min(1, Math.max(0, y / tall)).toFixed(3));
  let at = heads[0];
  for (const s of heads) if (s.getBoundingClientRect().top < innerHeight * .35) at = s;
  for (const a of links) a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + at.id);
  const name = $('h2', at).lastChild?.textContent ?? '';
  if ($('.in-section')) $('.in-section').textContent = [...$('h2', at).childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() || name;
  if (thumb && innerHeight < 480) thumb.classList.toggle('away', y > last && y > 80);
  last = y;
}
scroller.addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(where); } }, { passive: true });
where();

/* ---------- automata ---------- */
const MACHINES = {
  mod3: { states: [{ id: 'q0', name: 'q_0', x: 0, y: 0, loop: 0 }, { id: 'q1', name: 'q_1', x: 7.4, y: 0, loop: 0 }, { id: 'q2', name: 'q_2', x: 14.8, y: 0, loop: 0 }], alphabet: ['a', 'b'], start: 'q0', finals: ['q0'],
    moves: [['q0', 'a', 'q1'], ['q1', 'a', 'q2'], ['q2', 'a', 'q0'], ['q0', 'b', 'q0'], ['q1', 'b', 'q1'], ['q2', 'b', 'q2']] },
  silo: { states: [{ id: '0', name: '0', x: 0, y: 0 }, { id: '1', name: '1', x: 6, y: 0 }, { id: '2', name: '2', x: 12, y: 0 }], alphabet: ['a', 'b'], start: '0', finals: ['0'],
    moves: [['0', 'a', '1'], ['1', 'a', '2'], ['2', 'b', '1'], ['1', 'b', '0']] }
};
const called = (m, id) => m.states.find(s => s.id === id).name;
for (const box of $$('[data-machine]')) {
  const m = MACHINES[box.dataset.machine], d = createDrawing({ states: m.states, alphabet: m.alphabet, may: m.moves.map(([a, , b]) => [a, b]), pad: .25 });
  ($('.stage', box) ?? box).append(d.el);
  d.set({ start: m.start, finals: m.finals, moves: m.moves });
  const run = $('.run', box);
  if (!run) continue;
  const tape = $('.tape', run), said = $('.said', run);
  let word = run.dataset.word ?? '', turn = 0;
  const strip = (at = -1) => tape.innerHTML = word ? [...word].map((l, i) => `<b class="${i === at ? 'at' : i < at ? 'read' : ''}">${l}</b>`).join('') : `<b class="none">ε</b>`;
  const put = w => { turn++; word = w; strip(); d.token(null); said.innerHTML = maths(word ? 'Πάτα «Διάβασε», και κοίτα την τελεία.' : 'Η ε, η κενή λέξη. Διαβάζεται κι αυτή.'); };
  async function read(upTo = Infinity) {
    const mine = ++turn;
    said.innerHTML = maths(`Ξεκινάει από την ${called(m, m.start)}.`);
    d.token(m.start); strip(0); await sleep(350);
    let at = m.start;
    for (const [i, l] of [...word].entries()) {
      if (mine !== turn) return;
      if (i >= upTo) { strip(i); return; }
      strip(i); at = await d.step(at, l);
      if (mine !== turn) return;
      said.innerHTML = maths(`Διάβασε ${l}: είναι στην ${called(m, at)}.`); await sleep(200);
    }
    if (mine !== turn) return;
    const yes = m.finals.includes(at);
    strip(word.length);
    said.innerHTML = `<b class="verdict ${yes ? 'yes' : 'no'}">${yes ? 'ΝΑΙ' : 'ΟΧΙ'}</b>${maths(`Τελείωσε στην ${called(m, at)}, που ${yes ? '' : 'δεν '}είναι τελική.`)}`;
  }
  run.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l && word.length < 8) put(word + b.dataset.l); else if ('cut' in b.dataset) put(word.slice(0, -1)); else if ('read' in b.dataset) read();
  });
  strip();
  box.demo = { read, put };
}

/* ---------- one of several ---------- */
for (const box of $$('[data-right]')) {
  $('form', box).addEventListener('submit', e => {
    e.preventDefault();
    const chosen = $('input:checked', box); if (!chosen) return;
    const right = chosen.value === box.dataset.right;
    for (const o of $$('.option', box)) o.classList.remove('was-right', 'was-wrong');
    chosen.closest('.option').classList.add(right ? 'was-right' : 'was-wrong');
    box.dataset.state = right ? 'right' : 'wrong';
  });
  box.addEventListener('change', () => { delete box.dataset.state; for (const o of $$('.option', box)) o.classList.remove('was-right', 'was-wrong'); });
}

/* ---------- a word of one's own ---------- */
for (const box of $$('[data-check]')) {
  const input = $('input[type=text]', box), many = (w, l) => [...w].filter(c => c === l).length;
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) input.value += b.dataset.l; else if ('cut' in b.dataset) input.value = input.value.slice(0, -1); else return;
    delete box.dataset.state;
  });
  $('form', box).addEventListener('submit', e => {
    e.preventDefault();
    const w = input.value.trim(), right = w === 'aaabbb';
    if (!right) {
      $('.result.wrong .tape', box).innerHTML = w ? [...w].map(l => `<b>${l.replace(/[<&]/g, '')}</b>`).join('') : '<b class="none">ε</b>';
      $('.result.wrong .says', box).innerHTML = maths(/^[ab]*$/.test(w) ? /^a*b*$/.test(w) ? `Έχει ${many(w, 'a')} a και ${many(w, 'b')} b, και ${w.length} γράμματα.` : 'Μετά από b έρχεται πάλι a.' : 'Έχει και γράμματα που δεν είναι a ή b.');
    }
    box.dataset.state = right ? 'right' : 'wrong';
  });
}

/* ---------- cut the word and change i ---------- */
for (const box of $$('[data-cutter]')) {
  const word = box.dataset.word, first = +box.dataset.first, tape = $('.cutter .tape', box), out = $('.stepper output', box);
  let from = 1, long = 1, i = 1;
  const many = (w, l) => [...w].filter(c => c === l).length, cells = w => [...w].map(l => `<b>${l}</b>`).join('');
  function paint() {
    const x = word.slice(0, from), y = word.slice(from, from + long), z = word.slice(from + long), w = x + y.repeat(i) + z;
    tape.innerHTML = `<span class="part x" data-name="x${x ? '' : ' = ε'}">${cells(x)}</span>` + Array.from({ length: i }, (_, k) => `<span class="part y${k ? ' again' : ''}" data-name="y">${cells(y)}</span>`).join('') + `<span class="part z" data-name="z">${cells(z)}</span>`;
    out.innerHTML = maths(`i = ${i}`);
    const inside = many(w, 'a') === many(w, 'b');
    for (const s of $$('.says', box)) s.innerHTML = maths(`Τα a είναι ${many(w, 'a')} και τα b ${many(w, 'b')}.`);
    if (i === 1) delete box.dataset.state; else box.dataset.state = inside ? 'wrong' : 'right';
    if (i === 1 && box.dataset.touched) box.dataset.state = 'wrong';
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    box.dataset.touched = 1;
    if (b.dataset.y === 'left') from = Math.max(0, from - 1); else if (b.dataset.y === 'right') from = Math.min(first - long, from + 1);
    else if (b.dataset.y === 'more') long = Math.min(first - from, long + 1); else if (b.dataset.y === 'less') long = Math.max(1, long - 1);
    else if (b.dataset.i) i = Math.max(0, Math.min(3, i + +b.dataset.i));
    paint();
  });
  paint();
}

/* ---------- lines in order ---------- */
for (const box of $$('[data-order]')) {
  const list = $('.order', box);
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-move]'); if (!b) return;
    const li = b.closest('li'), to = +b.dataset.move < 0 ? li.previousElementSibling : li.nextElementSibling;
    if (to) +b.dataset.move < 0 ? to.before(li) : to.after(li);
    delete box.dataset.state; b.focus();
  });
  $('form', box).addEventListener('submit', e => {
    e.preventDefault();
    const order = $$('li', list).map(li => +li.dataset.n), bad = order.findIndex((n, k) => n !== k + 1);
    if (bad >= 0) $('.result.wrong .says', box).textContent = `Οι πρώτες ${bad} γραμμές είναι στη θέση τους. Κοίτα τη γραμμή ${bad + 1}: μπορείς να τη γράψεις πριν από αυτές που είναι κάτω της;`;
    box.dataset.state = bad < 0 ? 'right' : 'wrong';
  });
}

/* ---------- the corrector ---------- */
for (const box of $$('.corrector')) box.addEventListener('change', () => { const o = $('.sum output', box); if (o) o.textContent = $$('input:checked', box).reduce((n, c) => n + +c.value, 0); });

/* ---------- for the pictures: ?show=… puts the page in a state ---------- */
window.demo = {
  async show(what) {
    const pick = (id, v) => { $(`#${id} input[value=${v}]`).checked = true; $(`#${id} form`).requestSubmit(); };
    if (what === 'run') { const f = $('#fig-10-1').demo; await f.read(3); }
    if (what === 'ran') { const f = $('#fig-10-1').demo; await f.read(); }
    if (what === 'try-right') pick('try-10-1', 'yes');
    if (what === 'try-wrong') pick('try-10-1', 'no');
    if (what === 'cut') { for (const k of ['more', 'more']) $(`#try-10-2 [data-y=${k}]`).click(); $('#try-10-2 [data-i="1"]').click(); }
    if (what === 'cut-in') { $('#try-10-2 [data-i="-1"]').click(); $('#try-10-2 [data-i="1"]').click(); }
    if (what === 'word-wrong') { $('#p101').value = 'aabbbb'; $('#p-10-1 form').requestSubmit(); $('#p-10-1 .hint').open = true; }
    if (what === 'word-right') { $('#p101').value = 'aaabbb'; $('#p-10-1 form').requestSubmit(); }
    if (what === 'order-wrong') $('#p-10-3 form').requestSubmit();
    if (what === 'solution') { for (const h of $$('#p-10-4 .hint')) h.open = true; $('#p-10-4 .solution').open = true; for (const c of $$('#p-10-4 .point input').slice(0, 3)) c.click(); }
    if (what === 'p2-wrong') pick('p-10-2', 'no');
  }
};

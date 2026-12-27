/* The duel, one move at a time, without a clock. Every move returns beats with the whole picture after each.
   The player may hurry a walk or stand up in the middle: index.js only has to keep the picture and the beats still to come.
   stand/rise/away are the feet. press/clear/go/swap are the hands. move and task say what is possible next.
   Circles and letters start at 1. Only a bar on the floor uses the gaps between tiles, starting at 0. */
import { BOTH, EVEN, LEVELS, NUMBERS, RIGHT, ROOM, arrow, boundary, middle, count, counts, cut, has, judge, machine, number, parts, powered, reads, room, times, tries, unroll } from './rules.js';
import { BANNER, BIG, CALL, KEYS, LABELS, PARITY, STARTING, LINE, NO, TASK, bracket, often, pages, verdict } from './words.js';

const plain = (r, wide = false) => [...r].map((c, i) => ({ c: c.toLowerCase(), pow: wide && c !== c.toLowerCase(), id: 'w' + i }));
const blank = { samples: null, growing: false, cue: '', bar: null, times: null, line: null, middle: null, read: 0 };
const frame = good => good ? 'in' : 'out';
const graph = n => ({ n, circles: Array.from({ length: n }, () => ({ says: null, lamp: false, label: '' })), arrows: [], at: null, loop: null, banner: null });
function reveal(m, model) {
  m.real = model === RIGHT; m.parity = model === EVEN; m.arrows = model.arrows.map(a => ({ ...a }));
  m.circles.forEach((s, j) => { s.says = model.yes.includes(j + 1) ? 'yes' : 'no'; s.label = m.real ? LABELS[j] : m.parity ? PARITY[j] : ''; });
}
function clearLightKeepLoop(m) {
  m.at = m.banner = null;
  for (const s of m.circles) s.lamp = false;
}
function clearLight(m) {
  clearLightKeepLoop(m); m.loop = null;
  for (const a of m.arrows) delete a.edge;
}
/* A removed letter leaves its outline and its space. It is never read, or counted in the seams. */
function laid(level, w, c, k, preview = false) {
  const v = times(w, c, k), cells = [], { p, q } = c;
  plain(w).forEach((t, i) => {
    if (i < p - 1 || i >= q) cells.push(t);
    else if (i === p - 1) for (let j = 0; j < Math.max(1, k); j++) for (let h = p - 1; h < q; h++)
      cells.push({ id: j ? `y${j}-${h}` : 'w' + h, c: w[h], at: 'y', ghost: preview && j > 0, empty: !k });
  });
  /* Follow the original middle, including its empty outlines and any extra copies. */
  const run = level === 3 ? middle(w) : null;
  if (run && k > 1) {
    const extra = (k - 1) * (q - p + 1);
    if (q <= run.from) run.from += extra;
    if (p <= run.to) run.to += extra;
  }
  return { cells, middle: run, times: k, bar: { from: p - 1, to: p - 1 + (q - p + 1) * Math.max(1, k), text: bracket(k) }, tally: verdict(level, v) };
}
function edge(m, w, run, loop) {
  m.loop = { ...loop, circle: run[loop.q] };
  for (let i = loop.p - 1; i < loop.q; i++) arrow(m.arrows, run[i], w[i]).edge = true;
}
function lamp(m, yes) {
  const s = m.circles[m.at - 1]; s.says = yes ? 'yes' : 'no'; s.lamp = true;
}
const banner = (key, real) => ({ text: BANNER[key], tone: key === 'lost' ? 'gold' : real ? 'green' : 'grey' });

export function createMatch(visit = 0, wins = 3) {
  let level = 1, side = 'south', phase = 'idle', seated = false, begun = false, stands = NUMBERS[1][visit % 4];
  let r = '', w = '', c = null, k = 1, longer = false, gift = false, choice = false, real = false, finished = false, misses = 0;
  let minus = false, plus = false, intro = false, rounds = 0, original;
  let record, wonRounds = [], nextSize, firstGrowth = true, firstPower = true, firstBracket = true, firstWipe = true;
  const traced = new Set();
  let goal, baseGoal, again = 0, good = 0;
  let firstWalk = true, wrongSeen = false, needRight = false, changed = false, offered = false, shownPaper = false, seen = new Set(), beats = [];
  const sheets = new Map(), show = { level, side, n: null, machine: graph(null), frame: 'idle', cells: [], ...blank, tally: '', marks: { you: 0, him: 0 }, won: [], power: false, both: false, locked: false };
  const power = () => gift && (!stands || intro), can = () => choice && !real && !finished && phase !== 'times';
  const put = (what, data = {}, patch = {}) => {
    Object.assign(show, patch, { level, side, power: power() });
    beats.push({ do: what, ...data, show: structuredClone(show) });
  };
  const act = f => (...args) => { beats = []; f(...args); return beats; };
  const line = (...list) => list.flat().forEach(text => put('line', { text, seams: text === LINE.seams[0] }));
  const call = text => put('call', { text }), no = text => put('no', { text });
  const bare = () => level === 1 && !!stands;
  const acceptsWrong = () => bare() && !wrongSeen;
  function circles(n) {
    const machine = graph(n);
    /* Give the five their wider spacing before the first ring comes up. */
    if (real && n) machine.real = true;
    if (bare() && n) machine.at = 1;
    if (level === 4 && n === 2) reveal(machine, BOTH);
    put('circles', { n }, { machine, n, ...blank, line: show.line, middle: show.middle });
  }
  function mark(you) { const who = you ? 'you' : 'him'; show.marks[who]++; put('mark', { who }); }
  function writing() {
    if (bare()) { show.machine = graph(stands); show.machine.at = 1; }
    else clearLight(show.machine);
    const j = judge(level, r);
    const samples = level !== 5 && powered(r) ? [1, 2, 3].map(n => {
      const word = unroll(r, n);
      return { word, good: has(level, word) };
    }) : null;
    const line = j.in && samples && level !== 1 ? boundary(r, number(level, r).n) : null;
    return { ...blank, samples, cue: power() && firstPower ? 'up' : '', caption: bare() ? STARTING.still : '', line, middle: level === 3 && j.in ? middle(r) : null, cells: plain(r, true), locked: false, frame: r ? frame(j.in) : 'idle', tally: r ? verdict(level, r, j) : '' };
  }
  function erase() {
    if (!bare() || !show.machine.arrows.length) return;
    put('wipe', {}, writing());
    if (!changed) { changed = true; call(CALL.other); }
  }
  function clear() { erase(); r = ''; longer = false; put('wipe', {}, writing()); }
  function ready() {
    c = null; k = 1; longer = false;
    phase = finished ? 'over' : side === 'north' ? 'free' : 'word';
    clear(); if (!stands && level !== 5) circles(null);
  }
  function edit(way) {
    if (intro) return no(NO.first);
    if (way === 'down') { if (!r) return no(NO.empty); r = r.slice(0, -1); }
    else {
      const up = way === 'up', last = r.at(-1);
      if (up && (!power() || !last || powered(last))) return no(NO.alone);
      if (room(r) >= ROOM) return no(NO.full);
      r = up ? r.slice(0, -1) + last.toUpperCase() : r + (way === 'left' ? 'a' : 'b');
    }
    const pop = firstPower && way === 'up';
    if (pop) firstPower = false;
    erase();
    put(way === 'down' ? 'wipe' : 'type', { c: r.at(-1), pop }, writing());
  }

  /* A hand edit starts a new drawing. Only − and + get to reuse the very same arrows. */
  function walk(word, path, replay = false, refusal = false, slow = false) {
    const m = show.machine, { run, loop, yes = true } = path;
    const teach = bare() && firstWalk && !replay, pace = teach ? 'teach' : bare() || slow ? 'slow' : 'fast';
    m.banner = null; m.at = run[0]; for (const s of m.circles) s.lamp = false;
    put('tune', { word, pace, replay }, { read: 0, ...(show.growing ? { cells: plain(word), growing: false } : {}) });
    for (let j = 1; j < run.length; j++) {
      const from = run[j - 1], to = run[j], letter = word[j - 1], fresh = !arrow(m.arrows, from, letter);
      if (fresh && level === 1 && j === loop?.q) put('spring', { from });
      if (level === 1 && !refusal && fresh && j === loop?.q) {
        show.line = j;
        if (firstBracket) line(LINE.limit);
      }
      if (fresh) m.arrows.push({ from, to, c: letter });
      m.at = to;
      put('step', { k: j, from, to, fresh, pace, c: letter }, { read: j });
      if (!replay && j === loop?.q) {
        edge(m, word, run, loop);
        if (refusal) {
          const y = word.slice(loop.p - 1, loop.q), cells = plain(word);
          for (let i = loop.p - 1; word.startsWith(y, i); i += y.length)
            for (let j = i; j < i + y.length; j++) cells[j].at = 'y';
          put('back', { p: to, pace }, { cells });
        } else put('back', { p: to, pace }, { line: real || level === 5 ? null : j, ...laid(level, word, loop, 1), bar: null });
      }
    }
    const good = has(level, word), lost = yes !== good, first = !real && !replay && !!loop && side === 'south';
    lamp(m, yes); put('lamp', { yes }, { frame: frame(good), read: 0 });
    m.banner = banner(lost ? 'lost' : !yes ? 'no' : 'kept', real || level === 5);
    put('banner', m.banner);
    if (!first || teach || refusal) put('judge', { lost, real: real || level === 5 });
    if (loop && !replay && !refusal) put('set', {}, { bar: laid(level, word, loop, 1).bar });
  }
  function bracketReady() {
    phase = 'times';
    const fits = counts(w, c).includes(2);
    goal = baseGoal = level !== 1 ? TASK.times : !fits ? TASK.remove : stands ? TASK.dare : TASK.growLoop;
    put('set', {}, { cue: fits ? 'both' : 'left' });
    original = structuredClone(show);
    if (firstBracket) { firstBracket = false; line(CALL.dare, fits ? LINE.keys : LINE.tight); }
  }
  /* Keep a letter's identity as another comes out beside it. In particular the b tiles slide right together. */
  function expand(n) {
    const cells = [...r].flatMap((c, i) => Array.from({ length: powered(c) ? n : 1 }, (_, j) =>
      ({ id: 'w' + i + (j ? '-' + j : ''), c: c.toLowerCase() })));
    put('expand', { n }, { n, machine: graph(n), growing: true, cells, tally: verdict(1, unroll(r, n)) });
  }
  function give() {
    const j = judge(level, r);
    if (!r && level !== 4 && level !== 5) return no(NO.empty);
    const refusal = side === 'south' && !j.in && acceptsWrong();
    if (side === 'south' && !j.in && !refusal) return put('no', { text: NO.not(level, r, j), wrong: level === 1 && j.n ? '1n' : level });
    if (record && r !== record.r) { record = nextSize = null; wonRounds = []; }
    const { n, how } = nextSize ? { n: nextSize } : real ? { n: 5 } : number(level, r, stands);
    if (how === 'long') return no(NO.long(n));
    w = unroll(r, n); minus = plus = longer = false; k = 1;
    put('lock', {}, { ...writing(), caption: '', cue: '', samples: null, locked: true, tally: verdict(level, r, j) });
    const growth = level === 1 && firstGrowth && powered(r);
    if (growth) {
      firstGrowth = false;
      for (let i = 1; i <= n; i++) expand(i);
      call(CALL.growth); call(CALL.stop(n));
    } else if (!stands) {
      call(CALL.say(n, level === 5 || powered(r) ? 0 : r.length));
      if (level !== 5 || !show.n) circles(n);
    }
    if (powered(r) && !growth) put('unfold', { n }, { cells: plain(w), line: level === 5 || level === 1 ? null : n, middle: level === 3 ? middle(w) : null, tally: verdict(level, w) });
    c = refusal ? null : real ? reads(RIGHT, w).loop : level === 4 ? reads(BOTH, w).loop : cut(level, w, n);
    const path = real ? reads(RIGHT, w) : level === 5 ? reads(EVEN, w) : level === 4 ? reads(BOTH, w) : machine(w, n, refusal ? n - 1 : c?.p);
    /* A wrong word gets an actual rejecting state at the end of its walk. */
    walk(w, refusal ? reads({ arrows: path.arrows, yes: [] }, w) : path, false, refusal, growth);
    if (bare() && firstWalk) { firstWalk = false; show.stage = 4; line(LINE.after); }
    needRight = refusal;
    if (refusal) { wrongSeen = true; put('set', {}, { locked: false }); return; }
    if (level === 5) {
      if (!w) call(CALL.zero);
      if (side === 'north') {
        if (seen.has(w)) call(CALL.tried);
        seen.add(w);
        if (seen.size >= 2 && [...seen].some(word => !has(5, word))) {
          reveal(show.machine, EVEN); put('unmask'); line(LINE.even); win();
        } else ready();
      } else if (c) bracketReady();
      else { mark(false); offer(); }
      return;
    }
    if (real) {
      if (seen.has(w)) call(CALL.tried); else seen.add(w);
      if (!c) return answered();
      bracketReady(); if (!offered) { offered = true; call(CALL.try); } return;
    }
    if (side === 'north') {
      if (j.in) { call(CALL.right); ready(); }
      else unmask();
      return;
    }
    if (c) return bracketReady();
    mark(false);
    if (level === 4) { if (w) call(CALL.single); offer(); }
    else if (stands) { longer = true; call(CALL.short(w, n)); }
    else {
      if (!gift) { line(LINE.gift); gift = true; ready(); put('power', {}, { cue: firstPower ? 'up' : '' }); }
      else { ready(); line(CALL.use); hint(); }
    }
  }
  function hint() {
    misses++;
    if (level === 2 && misses === 3) call(CALL.help);
    if (level === 3 && misses === 2) call(CALL.earlier);
  }
  function press(way) {
    if (!seated) return;
    if (phase !== 'times') {
      if (phase === 'over' && !real) return no(NO.busy);
      return edit(way);
    }
    if (way === 'down' && real) return answered();
    if (!['left', 'right'].includes(way)) return no(NO.count);
    const d = way === 'left' ? -1 : 1;
    if (k + d === 0) minus = true;
    if (k + d > 1) plus = true;
    if (k + d < 0) return no(NO.under);
    if (k + d > 1 && !counts(w, c).includes(k + d)) return no(NO.over);
    k += d;
    if (k === 1) goal = baseGoal;
    else if (has(level, times(w, c, k))) goal = good++ ? TASK.still : TASK.good;
    const path = preview('count', w, c, k, d);
    /* A first removal and a first doubling each get a walk on the actual arrows. Keep the
       previous answer lit so the player can see where this walk has to end. */
    if (level === 1 && (k === 0 || k === 2) && !traced.has(k)) {
      traced.add(k);
      put('line', { text: k ? LINE.twice : LINE.skip, trace: { ...path, start: c.p - 1, length: c.q - c.p + 1, k } });
    }
  }
  function preview(beat, word, loop, i, d) {
    const m = show.machine, v = times(word, loop, i), path = reads(model(m), v);
    m.banner = null;
    m.at = path.run.at(-1);
    lamp(m, path.yes);
    const valid = has(level, v);
    put(beat, { d, k: i, y: parts(word, loop).y }, { ...laid(level, word, loop, i, true), read: 0, frame: frame(valid),
      line: i === 1 && !real && level !== 5 ? loop.q : null, caption: bare() && i !== 1 ? STARTING.caption(path.yes) : '',
      cue: beat === 'press' || i === 1 ? '' : valid ? i ? 'left' : 'right' : 'big' });
    return { word: v, run: path.run };
  }
  /* A player can preview the winning count, then change back before submitting. */
  const canBreak = () => c.wins?.length;
  const model = m => real ? RIGHT : level === 5 ? EVEN : { arrows: m.arrows, yes: m.circles.flatMap((s, j) => s.says === 'yes' ? [j + 1] : []) };
  function say() {
    if (k === 1) return no(NO.one);
    const v = times(w, c, k), m = show.machine, path = reads(model(m), v);
    put('solid', {}, { ...laid(level, w, c, k), cue: '', caption: '' }); walk(v, path, true);
    if (real) { call(CALL.holds); return answered(); }
    const lost = path.yes !== has(level, v); mark(lost);
    if (intro) { line(LINE.opening); intro = false; stands = null; ready(); line(CALL.yours); return; }
    if (level === 5) { call(v ? CALL.holds : CALL.zero); return offer(); }
    if (level === 4) { line(k ? CALL.double(w[1]) : count(v, 'ab') < count(w, 'ab') ? CALL.gone : CALL.same); return offer(); }
    if (lost) {
      if (stands) {
        show.done = 4;
        put('line', { text: LINE.late[0] }, { compare: [w, v] });
        show.compare = null;
        line(LINE.late[1], LINE.wipe); stands = null; ready();
        show.stage = 5; goal = firstWipe ? TASK.wiped : TASK.write; firstWipe = false;
        put('erase'); call(CALL.write);
      } else if (level === 1) another();
      else win();
    } else if (!c.immune) {
      call(level === 1 ? CALL.equal : CALL.more);
      const cue = k ? 'left' : 'right';
      k = 1; goal = baseGoal = again++ ? TASK.retry : TASK.again;
      m.banner = banner('kept'); put('same', {}, { ...laid(level, w, c, 1), line: c.q, cue, frame: 'in' });
    } else {
      if (level === 2) {
        if (!w.includes('b')) call(CALL.only);
        else { call(k ? CALL.more : CALL.spare(count(w, 'a') - count(w, 'b'))); call(CALL.fewer); }
      } else if (level === 6) { line(CALL.equalLoop, CALL.safe); }
      else if (!w.includes('a') || !w.includes('b')) call(CALL.alone(w[0]));
      else call(CALL.middle);
      ready(); hint();
    }
  }

  /* The sheet keeps the first walk, even if a different key wins the next one. */
  function another() {
    const n = show.n;
    record ??= { level, r, k, n, picture: { n, original, final: structuredClone(show) } };
    wonRounds.push({ n, k });
    const next = tries(1, r, n)[0];
    if (next) {
      if (wonRounds.length === 1) { call(CALL.add[0]); call(CALL.add[1]); }
      else call(CALL.another);
    } else if (wonRounds.length === 1) call(CALL.none);
    nextSize = next?.n;
    put('fold', {}, { ...blank, cells: plain(r, true), machine: graph(next ? n : null), n: next ? n : null,
      tally: verdict(1, r, judge(1, r)), frame: 'in' });
    if (!next) {
      line(LINE.more(n + 1), LINE.hundred, LINE.admit, LINE.terms);
      record.pages = pages(1, r, record.k, wonRounds);
      return win(record);
    }
    w = unroll(r, nextSize); c = cut(1, w, nextSize); k = 1; minus = plus = false;
    expand(nextSize); walk(w, machine(w, nextSize, c.p)); bracketReady();
  }

  /* The maker uses the same keys and walks as the player. On the way back even he must use the painted arrows. */
  function demonstrate(n) {
    const list = tries(level, r, n, k);
    if (level === 2 && !list.length) call(CALL.none);
    for (const t of list) {
      if (t === list[0]) line(CALL.tries(t.n > n)); else call(CALL.another);
      show.demo = t.n;
      put('tries', {}, { ...blank, line: boundary(r, t.n), cells: plain(r, true), machine: graph(show.n), tally: verdict(level, r, judge(level, r)), frame: 'in' });
      put('grow', { from: show.n, n: t.n }, { n: t.n, machine: graph(t.n) });
      const word = unroll(r, t.n), path = machine(word, t.n, t.p), v = times(word, t, k);
      put('unfold', { n: t.n }, { cells: plain(word), line: t.n, tally: verdict(level, word) });
      walk(word, path);
      const d = k ? 1 : -1;
      for (let i = 1; i !== k;) { i += d; preview('press', word, t, i, d); }
      put('send', { k }, laid(level, word, t, k));
      walk(v, reads(show.machine.arrows, v), true);
    }
    show.demo = null;
    line(...(level === 6 ? LINE.why[6](r) : LINE.why[level]));
  }
  function win(record = { level, r, k, n: show.n, pages: pages(level, r, k) }) {
    const n = show.n;
    if (level !== 1 && level !== 4 && level !== 5) {
      record.picture = { n, original, final: structuredClone(show) };
      demonstrate(n);
    }
    sheets.set(level, record); phase = 'over'; finished = true; r = ''; c = null;
    if (level === 1) show.done = 5;
    put('won', {}, { won: [...sheets.keys()], both: false }); put('sheet', { level });
    if (!shownPaper) { shownPaper = true; call(CALL.paper); }
    if (level === 4) line(CALL.end);
    if (level === 5) line(CALL.even);
  }
  function offer() {
    if (level === 5 && ++rounds < 2) { ready(); return; }
    if (!choice) { line(level === 5 ? LINE.offer : LINE.change); choice = true; show.both = true; }
    else call(CALL.wait);
    ready();
  }
  function swap() {
    if (!can()) return no();
    side = side === 'north' ? 'south' : 'north'; ready();
    put('walk', {}, { both: true }); put('set', {}, { both: false });
  }
  function unmask() {
    mark(true); line(LINE.unmask);
    real = true; stands = 5; clear(); circles(null); line(CALL.real); circles(5);
    reveal(show.machine, RIGHT); put('real');
  }
  function answered() {
    if (finished || seen.size < 2) { ready(); return; }
    const v = show.cells.filter(t => !t.empty).map(t => t.c).join('');
    if (count(v, 'ab') + count(v, 'ba') < 2) {
      r = w = 'abba'; put('set', {}, writing()); walk(w, reads(RIGHT, w));
    }
    line(LINE.seams, LINE.language); win();
  }

  function begin(next) {
    if (side === 'north') { side = 'south'; put('walk', {}, { both: true }); }
    if (next === 1 && begun) visit++;
    record = nextSize = null; wonRounds = [];
    level = next; intro = level === 3; rounds = 0; stands = intro ? 2 : NUMBERS[level]?.[visit % 4] ?? null;
    firstWalk = true; needRight = choice = real = finished = offered = changed = false; misses = 0; seen = new Set(); gift = level !== 1 && level !== 4;
    r = w = ''; c = null; k = 1; phase = 'word'; longer = false;
    put('level', {}, { ...writing(), demo: null, stage: level === 1 ? 3 : 0, done: 3, marks: { you: level === 1 && !begun ? wins : 0, him: 0 }, both: false, n: null, machine: graph(null) });
    if (stands) circles(stands);
    if (level === 4) line(CALL.four);
    else if (intro) {
      for (const c of 'abba') { r += c; put('lay', { c }, writing()); }
      line(CALL.intro);
    } else if (level !== 1) line(level === 6 ? CALL.last : level === 5 ? CALL.board : CALL.next);
    begun = true;
  }
  function stand() {
    if (seated) return;
    seated = true;
    if (!begun) begin(1);
    else if (phase === 'idle') {
      phase = side === 'north' ? 'free' : 'word';
      if (stands) circles(stands);
      if (real) { reveal(show.machine, RIGHT); put('real'); }
      put('set', {}, writing());
    } else put('set');
  }
  function away() {
    seated = false;
    if (phase !== 'over') { phase = 'idle'; c = null; longer = false; k = 1; w = ''; }
    if (phase === 'idle') Object.assign(show, writing(), { n: null, machine: graph(null) });
  }
  const offers = l => !seated && LEVELS.includes(l) && (l === 1 || sheets.has(l - 1));
  function choose(l) {
    if (!offers(l)) return;
    seated = true;
    if (begun) { clear(); circles(null); }
    begin(l);
  }
  function go() {
    if (!seated) return;
    if (phase === 'over' && !r) return begin(level % LEVELS.length + 1);
    if (phase === 'times') return say();
    give();
  }
  function move() {
    const end = phase === 'over' && !r, times = phase === 'times', up = r && !powered(r.at(-1)) ? r.at(-1) : '';
    return {
      big: end ? level === 6 ? BIG.again : BIG.level(level + 1) : times && k === 1 ? '' : BIG.give,
      intro, off: !!r && !end && !times && side === 'south' && !acceptsWrong() && !judge(level, r).in, middle: times ? often(k) : '', swap: phase === 'over' ? KEYS.sheet : can() ? KEYS.swap[side] : '',
      cross: times ? { left: KEYS.less, right: KEYS.more, down: real ? KEYS.other : '' } : end && !real ? null : { left: KEYS.a, right: KEYS.b, up: power() ? KEYS.power(up) : '', down: KEYS.wipe }
    };
  }
  function task(looking, touch) {
    if (!seated) return { text: phase === 'idle' && !begun ? STARTING.feet : phase !== 'over' ? TASK.back : level === 6 ? TASK.standAgain : TASK.standNext(level + 1) };
    if (looking) return { text: bare() && firstWalk ? TASK.paint : TASK.look };
    if (bare() && (firstWalk || needRight)) return { text: firstWalk ? TASK.bare : has(1,r) ? TASK.correct : TASK.accepted };
    if (phase === 'over' && !r) return { text: level === 6 ? touch ? TASK.restartTouch : TASK.restart : (touch ? TASK.nextTouch : TASK.next)(level + 1) };
    if (phase === 'times') {
      if (real) return { text: TASK.five };
      if (k === 1) return { text: goal };
      if (show.frame === 'out') return { text: level === 1 && !stands ? TASK.submit(show.n) : TASK.send };
      return { text: minus && plus && !canBreak() ? TASK.both : goal };
    }
    if (level === 1 && !stands) return { text: gift ? TASK.grow : goal };
    if (real) return { text: seen.size ? TASK.last : TASK.free };
    if (level === 3) return { text: intro ? TASK.first : TASK.middle };
    if (level === 5 && side === 'north') return { text: !seen.size ? TASK.even : [...seen].some(s => !has(5, s)) ? TASK.other : TASK.wrong };
    return { text: side === 'north' ? TASK.wrong : choice ? TASK.choice : longer ? TASK.longer : TASK.word };
  }
  return {
    stand: act(stand), rise: act(pause => { if (!pause && nextSize && phase === 'times') away(); else seated = false; }), away, press: act(press), go: act(go), swap: act(swap),
    clear: act(() => { if (intro) no(NO.first); else if (seated && phase !== 'times' && r) clear(); else no(phase === 'times' ? NO.count : NO.empty); }), offers, choose: act(choose),
    task, move, show, sheet: l => sheets.get(l),
    get level() { return level; }, get side() { return side; }, get phase() { return phase; }, get seated() { return seated; }, get begun() { return begun; },
    get won() { return [...sheets.keys()]; }, get all() { return sheets.size === LEVELS.length; }, get can() { return can(); }, get number() { return show.n; },
    get adding() { return !!nextSize; },
    get plain() { return w; }, get word() { return r; }, get cut() { return c; }, get count() { return k; }
  };
}

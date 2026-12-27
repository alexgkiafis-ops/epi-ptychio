/* The duel, one move at a time, without a clock. Every move returns beats with the whole picture after each.
   The player may hurry a walk or stand up in the middle: index.js only has to keep the picture and the beats still to come.
   stand/rise/away are the feet. press/clear/go/swap are the hands. move and task say what is possible next.
   Circles and letters start at 1. Only a bar on the floor uses the gaps between tiles, starting at 0. */
import { BOTH, EVEN, LEVELS, NUMBERS, RIGHT, ROOM, arrow, boundary, middle, count, counts, cut, has, judge, machine, number, parts, powered, reads, room, times, tries, unroll } from './rules.js';
import { BANNER, BIG, CALL, KEYS, LABELS, PARITY, LINE, NO, TASK, bracket, often, pages, verdict } from './words.js';

const plain = (r, wide = false) => [...r].map((c, i) => ({ c: c.toLowerCase(), pow: wide && c !== c.toLowerCase(), id: 'w' + i }));
const blank = { bar: null, times: null, line: null, middle: null, read: 0 };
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

export function createMatch(visit = 0) {
  let level = 1, side = 'south', phase = 'idle', seated = false, begun = false, stands = NUMBERS[1][visit % 4];
  let r = '', w = '', c = null, k = 1, retry = false, longer = false, gift = false, choice = false, real = false, finished = false, misses = 0;
  let minus = false, plus = false, intro = false, rounds = 0, original;
  let rang = false, changed = false, offered = false, shownPaper = false, seen = new Set(), beats = [];
  const sheets = new Map(), show = { level, side, n: null, machine: graph(null), frame: 'idle', cells: [], ...blank, tally: '', marks: { you: 0, him: 0 }, won: [], power: false, both: false, locked: false };
  const power = () => gift && (!stands || intro), can = () => choice && !real && !finished && phase !== 'times';
  const put = (what, data = {}, patch = {}) => {
    Object.assign(show, patch, { level, side, power: power() });
    beats.push({ do: what, ...data, show: structuredClone(show) });
  };
  const act = f => (...args) => { beats = []; f(...args); return beats; };
  const line = (...list) => list.forEach(text => put('line', { text, seams: text === LINE.seams }));
  const call = text => put('call', { text }), no = text => put('no', { text });
  function circles(n) {
    const machine = graph(n);
    /* Give the five their wider spacing before the first ring comes up. */
    if (real && n) machine.real = true;
    if (level === 4 && n === 2) reveal(machine, BOTH);
    put('circles', { n }, { machine, n, ...blank, line: show.line, middle: show.middle });
  }
  function mark(you) { const who = you ? 'you' : 'him'; show.marks[who]++; put('mark', { who }); }
  function writing() {
    clearLight(show.machine);
    const j = judge(level, r);
    const line = j.in && powered(r) && level !== 5 ? boundary(r, number(level, r).n) : null;
    return { ...blank, line, middle: level === 3 && j.in ? middle(r) : null, cells: plain(r, true), locked: false, frame: r ? frame(j.in) : 'idle', tally: r ? verdict(level, r, j) : '' };
  }
  function clear() { r = ''; longer = false; put('wipe', {}, writing()); }
  function ready() {
    c = null; k = 1; retry = longer = false;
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
    if (longer && r.length >= stands) longer = false;
    put(way === 'down' ? 'wipe' : 'type', { c: r.at(-1) }, writing());
  }

  /* Paint only as he goes. An arrow left by a previous word can stay if it agrees with this walk. */
  function walk(word, path, replay = false) {
    const m = show.machine, { run, loop, yes = true } = path, pace = level === 1 && stands ? !rang && loop && !replay ? 'teach' : 'slow' : 'fast';
    if (!replay && path.arrows?.some(a => { const old = arrow(m.arrows, a.from, a.c); return old && old.to !== a.to; })) {
      m.arrows = []; for (const s of m.circles) s.says = null;
      put('wipe'); if (!changed) { changed = true; call(CALL.other(m.n)); }
    }
    m.banner = null; m.at = run[0]; for (const s of m.circles) s.lamp = false;
    put('tune', { word, pace, replay }, { read: 0 });
    for (let j = 1; j < run.length; j++) {
      const from = run[j - 1], to = run[j], letter = word[j - 1], fresh = !arrow(m.arrows, from, letter);
      if (fresh) m.arrows.push({ from, to, c: letter });
      m.at = to;
      put('step', { k: j, from, to, fresh, pace, c: letter }, { read: j });
      if (!replay && j === loop?.q) {
        edge(m, word, run, loop);
        const teach = pace === 'teach';
        put('back', { p: to, pace }, { line: real || level === 5 || teach ? null : j, ...laid(level, word, loop, 1) });
        if (teach) { rang = true; put('line', { text: LINE.back(stands), drop: true }, { line: j }); }
      }
    }
    const good = has(level, word), lost = yes !== good, first = !real && !replay && !!loop && side === 'south';
    lamp(m, yes); put('lamp', { yes }, { frame: frame(good), read: 0 });
    m.banner = banner(lost ? 'lost' : !yes ? 'no' : first ? 'first' : 'kept', real || level === 5);
    put('banner', m.banner);
    if (!first) put('judge', { lost, real: real || level === 5 });
  }
  function give() {
    const j = judge(level, r);
    if (!r && level !== 4 && level !== 5) return no(NO.empty);
    if (side === 'south' && !j.in) return put('no', { text: NO.not(level, r, j), wrong: true });
    const { n, how } = real ? { n: 5 } : number(level, r, stands);
    if (how === 'long') return no(NO.long(n));
    w = unroll(r, n); minus = plus = retry = longer = false; k = 1;
    put('lock', {}, { ...writing(), locked: true, tally: verdict(level, r, j) });
    if (!stands) {
      call(CALL.say(n, level === 5 || powered(r) ? 0 : r.length));
      if (level !== 5 || !show.n) circles(n);
    }
    if (powered(r)) put('unfold', { n }, { cells: plain(w), line: level === 5 ? null : n, middle: level === 3 ? middle(w) : null, tally: verdict(level, w) });
    c = real ? reads(RIGHT, w).loop : level === 4 ? reads(BOTH, w).loop : cut(level, w, n);
    const path = real ? reads(RIGHT, w) : level === 5 ? reads(EVEN, w) : level === 4 ? reads(BOTH, w) : machine(w, n, c?.p);
    walk(w, path);
    if (level === 5) {
      if (!w) call(CALL.zero);
      if (side === 'north') {
        if (seen.has(w)) call(CALL.tried);
        seen.add(w);
        if (seen.size >= 2 && [...seen].some(word => !has(5, word))) {
          reveal(show.machine, EVEN); put('unmask'); line(LINE.even); win();
        } else ready();
      } else if (c) phase = 'times';
      else { mark(false); offer(); }
      return;
    }
    if (real) {
      if (seen.has(w)) call(CALL.tried); else seen.add(w);
      if (!c) return answered();
      phase = 'times'; if (!offered) { offered = true; call(CALL.try); } return;
    }
    if (side === 'north') {
      if (j.in) { call(CALL.right); ready(); }
      else unmask();
      return;
    }
    if (c) { original = structuredClone(show); phase = 'times'; if (level === 1 && stands) call(CALL.loop); return; }
    mark(false);
    if (level === 4) { if (w) call(CALL.single); offer(); }
    else if (stands) { longer = true; call(CALL.short(w, n)); }
    else {
      if (!gift) { line(LINE.gift[0]); gift = true; ready(); line(LINE.gift[1]); }
      else { ready(); call(CALL.use); hint(); }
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
    k += d; clearLightKeepLoop(show.machine);
    preview('count', w, c, k, d);
  }
  function preview(beat, word, loop, i, d) {
    put(beat, { d, k: i, y: parts(word, loop).y }, { ...laid(level, word, loop, i, true), read: 0, frame: frame(has(level, times(word, loop, i))) });
  }
  /* A player can preview the winning count, then change back before submitting. */
  const canBreak = () => c.wins?.length;
  function say() {
    if (k === 1) return no(NO.one);
    const v = times(w, c, k), m = show.machine, model = real ? RIGHT : level === 5 ? EVEN : { arrows: m.arrows, yes: m.circles.flatMap((s, j) => s.says === 'yes' ? [j + 1] : []) };
    const path = reads(model, v);
    put('solid', {}, laid(level, w, c, k)); walk(v, path, true);
    if (real) { call(CALL.holds); return answered(); }
    const lost = !has(level, v); mark(lost);
    if (intro) { line(LINE.opening); intro = false; stands = null; ready(); call(CALL.yours); return; }
    if (level === 5) { call(v ? CALL.holds : CALL.zero); return offer(); }
    if (level === 4) { call(k ? CALL.double(w[1]) : count(v, 'ab') < count(w, 'ab') ? CALL.gone : CALL.same); return offer(); }
    if (lost) {
      if (stands) { line(...LINE.first); stands = null; ready(); call(CALL.unsaid); }
      else win();
    } else if (!c.immune) {
      call(level === 1 ? CALL.equal : CALL.more); k = 1; retry = true;
      m.banner = banner('first'); put('same', {}, { ...laid(level, w, c, 1), frame: 'in' });
    } else {
      if (level === 2) {
        if (!w.includes('b')) call(CALL.only);
        else { call(k ? CALL.more : CALL.spare(count(w, 'a') - count(w, 'b'))); call(CALL.fewer); }
      } else if (level === 6) { call(CALL.equalLoop); call(CALL.safe); }
      else if (!w.includes('a') || !w.includes('b')) call(CALL.alone(w[0]));
      else call(CALL.middle);
      ready(); hint();
    }
  }

  /* The maker uses the same keys and walks as the player. On the way back even he must use the painted arrows. */
  function demonstrate(n) {
    const list = tries(level, r, n, k);
    if (level <= 2 && !list.length) call(CALL.none);
    for (const t of list) {
      show.demo = t.n;
      call(t === list[0] ? CALL.tries(t.n > n) : CALL.another);
      put('tries', {}, { ...blank, line: boundary(r, t.n), cells: plain(r, true), machine: graph(show.n), tally: verdict(level, r, judge(level, r)), frame: 'in' });
      put('grow', { from: show.n, n: t.n }, { n: t.n, machine: graph(t.n) });
      const word = unroll(r, t.n), path = machine(word, t.n, t.p), v = times(word, t, k);
      put('unfold', { n: t.n }, { cells: plain(word), line: t.n, tally: verdict(level, word) });
      walk(word, path);
      clearLightKeepLoop(show.machine);
      const d = k ? 1 : -1;
      for (let i = 1; i !== k;) { i += d; preview('press', word, t, i, d); }
      put('send', { k }, laid(level, word, t, k));
      walk(v, reads(show.machine.arrows, v), true);
    }
    show.demo = null;
    line(...(level === 6 ? LINE.why[6](r) : LINE.why[level]));
  }
  function win() {
    const n = show.n, record = { level, r, k, n, pages: pages(level, r, k) };
    if (level !== 4 && level !== 5) {
      record.picture = { n, original, final: structuredClone(show) };
      demonstrate(n);
    }
    sheets.set(level, record); phase = 'over'; finished = true; r = ''; c = null;
    put('won', {}, { won: [...sheets.keys()], both: false }); put('sheet', { level });
    if (!shownPaper) { shownPaper = true; call(CALL.paper); }
    if (level === 4) CALL.end.forEach(call);
    if (level === 5) call(CALL.even);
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
    real = true; stands = 5; clear(); circles(null); call(CALL.real); circles(5);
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
    level = next; intro = level === 3; rounds = 0; stands = intro ? 2 : NUMBERS[level]?.[visit % 4] ?? null;
    choice = real = finished = offered = changed = rang = false; misses = 0; seen = new Set(); gift = level !== 1 && level !== 4;
    r = w = ''; c = null; k = 1; phase = 'word'; retry = longer = false;
    put('level', {}, { ...writing(), demo: null, marks: { you: 0, him: 0 }, both: false, n: null, machine: graph(null) });
    if (stands) circles(stands);
    if (level === 1) { put('mine'); line(...LINE.start); }
    else if (level === 4) call(CALL.four);
    else if (intro) {
      for (const c of 'abba') { r += c; put('lay', { c }, writing()); }
      call(CALL.intro);
    } else call(level >= 5 ? CALL.board : CALL.next);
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
    if (phase !== 'over') { phase = 'idle'; c = null; retry = longer = false; k = 1; w = ''; }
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
      intro, off: !!r && !end && !times && side === 'south' && !judge(level, r).in, middle: times ? often(k) : '', swap: phase === 'over' ? KEYS.sheet : can() ? KEYS.swap[side] : '',
      cross: times ? { left: KEYS.less, right: KEYS.more, down: real ? KEYS.other : '' } : end && !real ? null : { left: KEYS.a, right: KEYS.b, up: power() ? KEYS.power(up) : '', down: KEYS.wipe }
    };
  }
  function task(looking, touch) {
    if (!seated) return { text: phase === 'idle' ? TASK.stand : phase !== 'over' ? TASK.back : level === 6 ? TASK.standAgain : TASK.standNext(level + 1) };
    if (looking) return { text: TASK.look };
    if (phase === 'over' && !r) return { text: level === 6 ? touch ? TASK.restartTouch : TASK.restart : (touch ? TASK.nextTouch : TASK.next)(level + 1) };
    if (phase === 'times') {
      if (real) return { text: TASK.five };
      if (k === 1) return { text: retry ? TASK.again : TASK.times };
      if (show.frame === 'out') return { text: TASK.bad };
      return { text: minus && plus && !canBreak() ? TASK.both : TASK.good(k) };
    }
    if (real) return { text: seen.size ? TASK.last : TASK.free };
    if (level === 3) return { text: intro ? TASK.first : TASK.middle };
    if (level === 5 && side === 'north') return { text: !seen.size ? TASK.even : [...seen].some(s => !has(5, s)) ? TASK.other : TASK.wrong };
    return { text: side === 'north' ? TASK.wrong : choice ? TASK.choice : longer ? TASK.longer : TASK.word };
  }
  return {
    stand: act(stand), rise: act(() => { seated = false; }), away, press: act(press), go: act(go), swap: act(swap),
    clear: act(() => { if (intro) no(NO.first); else if (seated && phase !== 'times' && r) clear(); else no(phase === 'times' ? NO.count : NO.empty); }), offers, choose: act(choose),
    task, move, show, sheet: l => sheets.get(l),
    get level() { return level; }, get side() { return side; }, get phase() { return phase; }, get seated() { return seated; }, get begun() { return begun; },
    get won() { return [...sheets.keys()]; }, get all() { return sheets.size === LEVELS.length; }, get can() { return can(); }, get number() { return show.n; },
    get plain() { return w; }, get word() { return r; }, get cut() { return c; }, get count() { return k; }
  };
}

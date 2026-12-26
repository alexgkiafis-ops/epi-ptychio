/* The course of the duel: whose move it is, what has been said, who has won. No picture and no clock, so a whole evening of it is played in Node in a second (test/duel.test.js).

   Every act changes the state at once, up to the next move of the player, and gives back BEATS: what is to be seen and heard on the way there, in order. Whoever does not wait for them misses nothing:
   each beat carries `show`, the whole picture as it is after it, and the last one is match.show.

     const m = createMatch()
     m.stand()  m.rise()             onto his square, off it. The round waits       m.away()   gone from the place: an open round is dropped, level and word stay
     m.go()                          the big button, whatever it is now              m.press(way)   'left' 'right' 'up' 'down': the cross
     m.clear()                       all of the word                                 m.touch(k)  while he cuts: letter k of the word
     m.swap()                        the two change squares                          m.choose(level)  from the slabs
     m.move()  → { big, off, cross: { left, right, up, down } | null, middle, swap }   what the buttons say. Always exactly one thing is waited for
     m.task(looking, touch) → { text, parts }     looking: his bracket is under way
     m.phase                         'idle' nothing has begun, or it was dropped · 'word' · 'times' (he says i) · 'number' · 'cut' (on the other square) · 'over' a level is won
     m.side  m.level  m.seated  m.show  m.won

   A beat is { do, show, … }:
     call { text } over his head     line { text } in the talk box, waits for E     no { text } it cannot be done
     number { from, to } the yellow line runs      lock  the word is given      unfold { n } the powers become letters      looks { list, twice }  cut   his bracket comes down
     count { d } − or +      solid  i is said      tune { cells }  the word is played      judge { good }  the frame says it. good: for the player      again { i }  the row shows this i, and it stays inside
     mark { who }      back  the word lies there to be changed      type { c }  wipe  a tile more, or less      write  he lays his word      bar  the player's bracket moves
     turn { k }  one of the four slabs shows what the exam writes      won      level  the ground changes      walk  they change squares      express  the board shows the expression      set  nothing but the picture
   show = { level, side, light 0–4, slabs [4], turned 0–4, n, line (cells from the left, or null), frame 'idle' 'in' 'out', note, cells [{ c, pow, at 'x' 'y' 'z' '', ghost, id }], bar { from, to, text } | null, times, locked,
            marks { you, him }, won [levels], board, lines [record], power (the ⁿ is there), both (they may change squares) } */
import { LEVELS, ROOM, breaks, cut, cuts, has, hisWord, judge, looks, number, powered, room, says, times, unroll } from './rules.js';
import { BEGINS, BIG, CALL, CUT, GAME, KEYS, LOST, NO, POWER, PRESS, REGULAR, SLABS, TASK, THERE, UNSAID, WON, record, slab, verdict } from './words.js';

const ROUND = ['word', 'times', 'number', 'cut'];

export function createMatch() {
  const s = { level: 1, before: 0, side: 'south', phase: 'idle', open: false, seated: false, r: '', hidden: false, called: null, count: 1, w: '', n: 0, c: null, last: null, said: 3, t: 0, h: null, lost: {}, losses: 0, rounds: 0, streak: 0, there: 0, stand: null, moved: false, anchor: null, failed: 0 };
  const visits = { 1: 0, 2: 0, 3: 0, 4: 0 }, told = {}, won = new Set();
  const show = { level: 1, side: 'south', light: 0, slabs: [...SLABS], turned: 0, n: null, line: null, frame: 'idle', note: '', cells: [], bar: null, times: null, locked: false, marks: { you: 0, him: 0 }, won: [], board: 1, lines: [], power: false, both: false };

  /* ---------- Beats ---------- */
  let out = [];
  const put = (what, data = {}, change = {}) => { Object.assign(show, change, { power: !!told.hidden, both: s.rounds > 0 }); out.push({ do: what, ...data, show: structuredClone(show) }); };
  const call = text => put('call', { text }), line = (...all) => { for (const text of all.flat(2)) if (text) put('line', { text }); }, no = (text = null) => put('no', { text });
  const once = key => !told[key] && (told[key] = true);
  /** Every act goes through here: what it does, and then the beats. */
  const act = f => (...a) => { out = []; f(...a); return out; };
  const slabs = (k, text) => ({ slabs: show.slabs.map((t, i) => i === k ? text : t) });

  /* ---------- What lies on the row ---------- */
  const written = () => [...s.r].map((c, i) => ({ c: c.toLowerCase(), pow: c !== c.toLowerCase(), at: '', ghost: false, id: `w${i}` }));
  const plain = w => [...w].map((c, i) => ({ c, pow: false, at: '', ghost: false, id: `w${i}` }));
  /** The word with y written i times. ghost: he has not said it yet. */
  function laid(i, ghost = false) {
    const { p, q } = s.c, list = [];
    [...s.w].forEach((c, k) => { if (k < p || k >= q) list.push({ c, pow: false, at: k < p ? 'x' : 'z', ghost: false, id: `w${k}` }); else if (k === p) for (let j = 0; j < i; j++) for (let l = p; l < q; l++) list.push({ c: s.w[l], pow: false, at: 'y', ghost: ghost && j > 0, id: j ? `y${j}-${l}` : `w${l}` }); });
    return { cells: list, bar: { from: p, to: p + (q - p) * i, text: `× ${i}` }, times: i };
  }
  const y = () => s.w.slice(s.c.p, s.c.q);
  /** The word is his to change, and the frame answers at once. Of an empty row it says nothing: there is no word yet, and «ΑΝΗΚΕΙ» over nothing only puzzles. */
  const writing = () => { if (!s.r) return { cells: [], bar: null, times: null, locked: false, frame: 'idle', note: '', light: 2 }; const j = judge(s.level, s.r); return { cells: written(), bar: null, times: null, locked: false, frame: j.in ? 'in' : 'out', note: verdict(s.level, s.r, j), light: 2 }; };
  const fresh = () => ({ slabs: [...SLABS], turned: 0, lines: [], bar: null, times: null });

  /* ---------- A round from the player's square ---------- */
  function deal(again = false) {
    s.phase = 'word'; s.open = true;
    /* What regular means comes before the first number of a level that is not the first. But whoever has just heard how the game goes plays a round before that. */
    if (s.level > 1 && !told.regular && !s.busy) { told.regular = true; line(REGULAR(won.has(1) && s.before === 1)); }
    s.busy = false;
    const n = s.hidden ? null : says(s.level, visits[s.level] - 1);
    put('set', {}, { ...fresh(), light: 1, frame: 'idle', note: '', ...(show.n !== n && { n: null, line: null }) });
    if (n === null) { call(CALL.unsaid); put('set', { sound: 'lock' }, { n: null, line: null, ...slabs(0, UNSAID) }); }
    else { call(again && s.called === n ? CALL.still(n) : CALL.say(n)); runs(n); s.said = s.called = n; }
    put('set', {}, writing());
  }
  function runs(n) { if (show.line !== n) put('number', { from: 0, to: n }, { n, line: n, ...slabs(0, slab.n(n)) }); else put('set', {}, { n, ...slabs(0, slab.n(n)) }); }

  function give() {
    const { level, r } = s, j = judge(level, r), stands = s.hidden ? null : says(level, visits[level] - 1);
    if (!r) return no(NO.empty);
    if (!j.in) return no(NO.not(level, r, j, j.n === null && once('must')));
    if (stands !== null && !powered(r) && r.length < stands) return no(NO.short(r, stands));
    const { n, how } = number(level, r, stands, visits[level] - 1), w = s.w = unroll(r, n); s.n = n; s.said = n;
    put('lock', {}, { locked: true, light: 1, frame: 'idle', note: '', ...slabs(1, slab.w(r)) });
    if (how === 'short') s.lost.short = (s.lost.short ?? 0) + 1;
    if (stands === null) call(how === 'short' && s.lost.short > 1 ? CALL.every(n) : CALL.say(n));
    else if (powered(r)) { if (how === 'stands') line(WON.all); else { line(WON.mine(n)); call(CALL.say(n)); } }
    runs(n);
    if (powered(r)) put('unfold', { n }, { cells: plain(w) });
    if (how === 'short') return loses(short());
    const c = s.c = cut(level, w, n, s.h, s.t), same = c.immune && s.last === `${level} ${r} ${n} ${c.p} ${c.q}`;
    s.last = c.immune ? `${level} ${r} ${n} ${c.p} ${c.q}` : null;
    put('looks', { list: looks(level, w, n, c), twice: !c.immune }, { light: 3 });
    put('cut', {}, { ...laid(1), ...slabs(2, slab.y(y())) });
    call(same ? CALL.same : c.immune ? CALL.held : CALL.cut);
    if (once('cut')) line(CUT(n));
    s.phase = 'times'; s.count = 1;
    put('set', {}, { light: 4 });
  }
  function counted(d) {
    if (s.count + d < 0) return no(NO.under); if (s.count + d > 3) return no(NO.over);
    s.count += d; put('count', { d, y: y() }, laid(s.count, true));
  }
  function answers() {
    const i = s.count, { level, w, c } = s; if (i === 1) return no(NO.one); s.h = i;
    const v = times(w, c, i), inside = has(level, v), note = verdict(level, v, { in: inside, n: null, w: v });
    put('solid', {}, { ...laid(i), ...slabs(3, slab.i(i)) }); put('tune', { w: v });
    call(inside ? CALL.in : CALL.out); put('judge', { good: !inside }, { frame: inside ? 'in' : 'out', note, light: 0 });
    if (inside) loses(c.immune ? held() : missed(i)); else wins(i, v);
  }
  function mark(who) { put('mark', { who }, { marks: { ...show.marks, [who]: show.marks[who] + 1 } }); s.rounds++; }
  /** The word lies there again as he wrote it, and may be changed. */
  const back = () => put('back', {}, { ...writing(), light: 0 });

  /* ---------- He has won it: why ---------- */
  function loses(why) {
    const { level, w, c } = s, stuck = c?.immune && s.phase === 'times';
    s.t++; s.losses++; mark('him');
    if (stuck) for (const i of [0, 2, 3]) { const v = times(w, c, i); put('again', { i }, { ...laid(i), frame: 'in', note: verdict(level, v, { in: true, n: null, w: v }) }); }
    s.c = null; back(); line(why); deal(true);
  }
  const nth = kind => s.lost[kind] = (s.lost[kind] ?? 0) + 1;
  function short() {
    const k = s.lost.short, much = LOST.short(s.w, s.n);
    if (k === 1) return [much, LOST.always, once('power') ? POWER : null];
    return s.level === 1 ? [PRESS] : k === 2 ? [LOST.put] : [LOST.press3];
  }
  function held() {
    const { level, w, n, r } = s, front = /^(a+|b+)/.exec(w)[0].length;
    if (level === 4) {
      const why = w.length === 1 ? LOST.single : s.c.p ? LOST.second(w[s.c.p]) : LOST.doubled(w[0]);
      return s.losses === 1 ? [why, LOST.every] : s.losses >= 3 ? [LOST.none] : [why];
    }
    const open = s.hidden || powered(r), k = nth(open ? 'open' : 'cut'), power = open && !powered(r) && once('power') ? POWER : null;
    if (level === 2) {
      if (!open) return k === 1 ? LOST.pair(y()) : k === 2 ? [LOST.beside(n)] : [LOST.try2(n)];
      const why = front > 1 && !powered(r) ? LOST.lead(front, n) : LOST.unlike(n);
      return k === 1 ? [why, power] : [why, k === 2 && !powered(r) ? LOST.same : PRESS];
    }
    if (!open) return k === 1 ? [LOST.spare(w), LOST.word] : k === 2 ? [LOST.tight] : [LOST.try3(n)];
    return [LOST.spareAt(w, n), k === 1 ? power : k === 2 ? LOST.tight : LOST.press3];
  }
  /** His cut could have been beaten, with another number. */
  function missed() {
    const { level, n } = s, x = y(), k = nth('missed' + (x.includes('b') ? 'b' : 'a'));
    if (level === 1) return [x === s.w ? LOST.whole : LOST.even(x), LOST.other];
    if (!x.includes('b')) return k === 1 ? [LOST.added, LOST.other] : [LOST.never];
    return k === 1 ? [LOST.took(x), s.c.aimed ? LOST.habit : null] : [LOST.fill(n)];
  }

  /* ---------- The player has won it ---------- */
  function wins(i, v) {
    const { level, w, n, r } = s, x = y(), l = w[0], same = [...w.slice(0, n)].every(c => c === l);
    s.t++; mark('you');
    if (powered(r)) return levelWon(i);
    s.c = null; back();
    const one = once('yours') ? WON.yours : null;
    if (level === 3) line(!x.includes('b') && i === 0 ? WON.gone(x, v) : WON.now(3, v), one, same ? null : WON.saw);
    else line(WON.now(level, v), one, level === 2 && same ? (l === 'b' && told.front ? WON.bToo : WON.front(n, l)) : null);
    if (level === 2 && l === 'a') told.front = true;
    s.hidden = true;
    const first = once('hidden');
    line(level === 1 ? WON.first(n) : [WON.then(n), first ? WON.after : null]);
    deal();
  }
  function levelWon(i) {
    const { level, r } = s, { slabs: texts, lines } = record(level, r, i);
    line(WON.level[level](r[0].toLowerCase()));
    texts.forEach((t, k) => put('turn', { k }, { bar: null, ...slabs(k, t), turned: k + 1, lines: [...show.lines, ...lines[k]] }));
    if (once('paper')) line(WON.paper);
    over();
  }
  function over() { won.add(s.level); s.phase = 'over'; s.open = false; put('won', {}, { won: [...won].sort(), light: 0 }); }

  /* ---------- The other square: he says the number and cuts ---------- */
  const five = n => Math.max(1, Math.min(5, n));
  function ask() {
    s.phase = 'number'; s.open = true; s.count = five(s.said); s.c = null;
    put('set', {}, { ...fresh(), n: null, line: null, frame: 'idle', note: '', cells: [], locked: false, light: 1, ...slabs(0, slab.n(s.count)) });
  }
  function names() {
    const { level } = s, n = s.n = s.said = s.count, stand = s.stand;
    /* The bracket stays where he put it, as far as this number lets it. */
    if (stand) { const long = Math.min(n, stand.q - stand.p); stand.q = Math.min(n, stand.q); stand.p = Math.max(0, stand.q - long); if (stand.q - stand.p < long) stand.q = stand.p + long; }
    call(CALL.heard(n)); runs(n);
    const w = s.w = hisWord(level, n, stand, s.there); s.c = stand ? { ...stand } : { p: 0, q: 1 }; s.moved = false; s.anchor = null; s.phase = 'cut';
    call(s.there ? CALL.other : CALL.writes);
    const j = judge(level, w); put('write', { w }, { cells: plain(w), frame: 'in', note: verdict(level, w, j), light: 2, locked: true, ...slabs(1, slab.w(w)) });
    put('bar', {}, bracket());
  }
  const bracket = () => ({ ...laid(1), frame: 'idle', note: '', light: 3, ...slabs(2, slab.y(y())) });
  function moves(p, q) { if (p < 0 || q > s.n || q <= p) return no(); s.c = { p, q }; s.moved = true; put('bar', {}, bracket()); }
  function cuts2() {
    const { level, w, n, c } = s, i = breaks(level, w, c), good = i === null; s.stand = { ...c }; s.there++;
    if (good) {
      call(CALL.three); put('set', {}, { light: 4 });
      for (const i of [0, 2, 3]) { const v = times(w, c, i); put('again', { i }, { ...laid(i), frame: 'in', note: verdict(level, v, { in: true, n: null, w: v }), ...slabs(3, slab.i(i)) }); }
      call(CALL.holds); put('judge', { good }, { frame: 'in', light: 0 }); mark('you'); s.streak++;
      if (s.streak >= 3) return finds();
      line(s.streak > 1 && !s.moved ? THERE.still : THERE.holds);
    } else {
      const v = times(w, c, i);
      call(CALL.times(i)); put('solid', {}, { ...laid(i), light: 4, ...slabs(3, slab.i(i)) }); put('tune', { w: v });
      call(CALL.out); put('judge', { good }, { frame: 'out', note: verdict(level, v, { in: false, n: null, w: v }), light: 0 }); mark('him'); s.streak = 0;
      if (level < 4) line(THERE.only_a(n, v), once('always') ? THERE.always : null);
      else if (n === 1) line(THERE.one);
      else if (c.p) line(THERE.back(v));
      else line([THERE.front(v), THERE.leave, THERE.only][Math.min(2, s.failed++)]);
    }
    ask();
  }
  function finds() { const [a, b, c] = WON.level[4](); line(a, b, c); put('express', {}, { board: 'over' }); line(WON.exam); over(); }

  /* ---------- Levels, squares, coming and going ---------- */
  function begin(level) {
    const again = visits[level] > 0;
    if (s.side === 'north') { call(CALL.home); walk('south'); }
    if (s.level !== level) s.before = s.level;
    visits[level]++;
    Object.assign(s, { level, r: '', hidden: false, called: null, c: null, last: null, t: 0, h: null, lost: {}, losses: 0, streak: 0, there: 0, stand: null, failed: 0, open: true });
    put('level', {}, { ...fresh(), level, board: level, n: null, line: null, frame: 'idle', note: '', cells: [], locked: false, marks: { you: 0, him: 0 }, light: 0 });
    s.busy = once('game'); if (s.busy) line(GAME); else if (level > 1 && told.regular) { if (again) call(CALL.again(level)); line(BEGINS[level]); return deal(); }
    if (again) call(CALL.again(level));
    deal();
  }
  const whole = () => LEVELS.every(k => won.has(k)), next = () => s.level < 4 ? s.level + 1 : LEVELS.find(k => !won.has(k)) ?? 1;
  function walk(side) { s.side = side; s.c = null; put('walk', {}, { side, ...fresh(), cells: [], n: null, line: null, frame: 'idle', note: '', locked: false, light: 0 }); }

  const m = {
    get phase() { return s.phase; }, get side() { return s.side; }, get level() { return s.level; }, get seated() { return s.seated; }, get show() { return show; }, get won() { return [...won]; }, get word() { return s.r; }, get begun() { return visits[1] + visits[2] + visits[3] + visits[4] > 0; },
    get all() { return whole(); }, get cut() { return s.c && { ...s.c }; }, get plain() { return s.w; }, get number() { return s.n; }, get can() { return s.rounds > 0 && ROUND.includes(s.phase); },
    stand: act(() => {
      s.seated = true;
      if (s.phase === 'over') { if (s.level === 4 && whole()) call(CALL.all); return; }
      if (s.phase !== 'idle') return void call(CALL.on);
      if (!m.begun) return begin(1);
      call(CALL.on); if (s.side === 'north') ask(); else deal();
    }),
    rise: act(() => { s.seated = false; if (ROUND.includes(s.phase)) call(CALL.wait); }),
    away: act(() => {
      s.seated = false; if (!ROUND.includes(s.phase)) return;
      s.phase = 'idle'; s.c = null; s.w = '';
      put('set', {}, { ...fresh(), n: null, line: null, frame: 'idle', note: '', cells: s.side === 'south' ? written() : [], locked: false, light: 0 });
    }),
    choose: act(level => {
      s.seated = true;
      if (ROUND.includes(s.phase) && level !== s.level) call(CALL.leave(s.level, level));
      begin(level);
    }),
    swap: act(() => {
      if (!m.can) return no();
      if (s.phase === 'times' || s.phase === 'cut') call(CALL.drop);
      if (s.side === 'south') { if (s.level === 4 && !s.losses && once('early')) call(CALL.early); walk('north'); if (once('there')) line(THERE.rules); else call(CALL.asYouLike); ask(); } else { call(CALL.home); walk('south'); deal(); }
    }),
    go: act(() => { if (s.phase === 'over') begin(next()); else ({ word: give, times: answers, number: names, cut: cuts2 })[s.phase]?.(); }),
    press: act(way => {
      const d = { left: -1, right: 1 }[way];
      if (s.phase === 'word') {
        if (way === 'down') { if (!s.r) return no(); s.r = s.r.slice(0, -1); return put('wipe', {}, writing()); }
        if (way === 'up') {
          if (!told.hidden) return no(); if (!s.r) return no(NO.alone);
          const c = s.r.at(-1), up = c.toUpperCase(), turned = s.r.slice(0, -1) + (c === up ? c.toLowerCase() : up);
          if (room(turned) > ROOM) return no(NO.full); s.r = turned; return put('type', { c: up === c ? c.toLowerCase() : up }, writing());
        }
        if (room(s.r) >= ROOM) return no(NO.full); const c = d < 0 ? 'a' : 'b'; s.r += c; return put('type', { c }, writing());
      }
      if (s.phase === 'times') return d ? counted(d) : no();
      if (s.phase === 'number') { if (!d || five(s.count + d) !== s.count + d) return no(); s.count += d; return put('count', { d, y: '' }, slabs(0, slab.n(s.count))); }
      if (s.phase !== 'cut') return no();
      const { p, q } = s.c; if (d) return moves(p + d, q + d);
      return way === 'down' ? moves(p, q - 1) : q < s.n ? moves(p, q + 1) : moves(p - 1, q);
    }),
    clear: act(() => { if (s.phase !== 'word' || !s.r) return no(); s.r = ''; put('wipe', {}, writing()); }),
    touch: act(k => { if (s.phase !== 'cut' || k < 0 || k >= s.n) return no(); const a = s.anchor; if (a === null) { s.anchor = k; return moves(k, k + 1); } s.anchor = null; moves(Math.min(a, k), Math.max(a, k) + 1); }),

    move() {
      const none = { big: '', off: true, cross: null, middle: '', swap: m.can };
      if (s.phase === 'word') return { ...none, big: BIG.give, off: false, cross: { left: KEYS.a, right: KEYS.b, up: told.hidden ? KEYS.power : '', down: KEYS.wipe } };
      if (s.phase === 'times') return { ...none, big: s.count === 1 ? BIG.one : BIG.say(s.count), off: s.count === 1, cross: { left: KEYS.less, right: KEYS.more, up: '', down: '' }, middle: `× ${s.count}` };
      if (s.phase === 'number') return { ...none, big: BIG.say(s.count), off: false, cross: { left: KEYS.less, right: KEYS.more, up: '', down: '' }, middle: String(s.count) };
      if (s.phase === 'cut') return { ...none, big: BIG.cut, off: false, cross: { left: KEYS.left, right: KEYS.right, up: KEYS.longer, down: KEYS.shorter } };
      if (s.phase === 'over') return { ...none, big: whole() && next() === 1 ? BIG.again : BIG.level(next()), off: false };
      return none;
    },
    task(looking = false, touch = false) {
      const there = s.side === 'north', stands = s.hidden ? null : says(s.level, Math.max(0, visits[s.level] - 1)), again = whole() && next() === 1;
      const text = s.phase === 'over' && !s.seated ? (again ? TASK.standAgain : TASK.standNext) : s.phase === 'over' ? (again ? (touch ? TASK.againTouch : TASK.again) : (touch ? TASK.nextTouch : TASK.next)(next())) : !s.seated ? (s.open ? TASK.back : TASK.stand) : looking ? (there ? TASK.holds : TASK.look)
        : s.phase === 'word' ? (s.level === 4 && s.losses > 1 ? TASK.swap : stands === null ? TASK.hidden : TASK.word(stands)) : s.phase === 'times' ? TASK.times : s.phase === 'number' ? TASK.number : s.phase === 'cut' ? TASK.cut(s.n) : TASK.stand;
      const at = s.phase === 'over' ? 4 : { word: stands === null ? 0 : 1, times: 3 }[s.phase] ?? 0;
      return { text: typeof text === 'function' ? text(next()) : text, want: TASK.want[s.side], why: TASK.why, done: there ? null : at };
    }
  };
  /** Every cut the player may lay now, for whoever tries all of them. */
  m.may = () => s.phase === 'cut' ? cuts(s.w, s.n) : [];
  return m;
}

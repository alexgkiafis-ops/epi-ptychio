/* The course of the duel: whose move it is, what has been said, who has won. No picture and no clock, so a whole evening of it is played in Node in a second (test/duel.test.js).

   Every act changes the state at once, up to the next move of the player, and gives back BEATS: what is to be seen and heard on the way there, in order. Whoever does not wait for them misses nothing:
   each beat carries `show`, the whole picture as it is after it, and the last one is match.show.

     const m = createMatch()
     m.stand()  m.rise()             onto his square, off it. The round waits       m.away()   gone from the place: an open round is dropped, level and word stay
     m.go()                          the big button, whatever it is now              m.press(way)   'left' 'right' 'up' 'down': the cross
     m.clear()                       all of the word                                 m.touch(k)  while he cuts: letter k of the word
     m.swap()                        the two change squares, on the last level       m.choose(level)  from the slabs, where m.offers(level): the one before it is won, and no round waits
     m.move()  → { big, off, cross: { left, right, up, down } | null, middle, swap }   what the buttons say, '' for one that is not there. Always exactly one thing is waited for
     m.task(looking, touch) → { text, parts }     looking: his bracket is under way, or he tries that of the player. The state is already what comes after that, and what is shown goes before it
     m.phase                         'idle' nothing has begun, or it was dropped · 'word' · 'times' (he says i) · 'number' · 'cut' (on the other square) · 'over' a level is won
     m.side  m.level  m.seated  m.show  m.won

   A beat is { do, show, … }:
     call { text } over his head     line { text, seams } in the talk box, waits for E. seams: the ab and ba on the row light up in turn     no { text } it cannot be done
     number { from, to } the yellow line runs      lock  the word is given      unfold { n } the powers become letters      looks { list, twice }  cut   his bracket comes down
     count { d } − or +      solid  i is said      tune { cells }  the word is played      judge { good }  the frame says it. good: for the player      again { i }  the row shows this i. With show.had nobody has said it
     mark { who }      back  the row is the player's again: a word that cannot win any more is gone, so nobody gives it by accident      type { c }  wipe  a tile more, or less      write  he lays his word      bar  the player's bracket moves
     turn { k }  the slabs up to this one show what the exam writes, with the row as it was then. Waits for E      won      level  the ground changes      walk  they change squares      express  the board shows the expression      set  nothing but the picture
   show = { level, side, light 0–4, slabs [4], turned 0–4, n, line (cells from the left, or null), frame 'idle' 'in' 'out', note, cells [{ c, pow, at 'x' 'y' 'z' '', ghost, id }], bar { from, to, text } | null, times, had, locked,
            marks { you, him }, won [levels], board, lines [record] and notes [what their signs say], power (the ⁿ is there), both (they may change squares) }
     had: the row shows what would have been with another number. That is always he who shows it, he says so each time, and the slab of the player goes on saying what the player has said
     lines: while the proof is written those of this move, and in the end all of them
   After a verdict the row stays as it was judged until he has said why. */
import { LEVELS, ROOM, against, breaks, cut, cuts, has, hisWords, judge, looks, number, powered, room, says, times, unroll } from './rules.js';
import { BEGINS, BIG, CALL, CHOICE, CUT, GAME, KEYS, LOST, NO, PAPER, POWER, PRESS, PROOF, REGULAR, SAME, SLABS, TASK, THERE, UNSAID, WON, record, slab, verdict } from './words.js';

const ROUND = ['word', 'times', 'number', 'cut'];

export function createMatch() {
  const s = { level: 1, before: 0, side: 'south', phase: 'idle', open: false, seated: false, r: '', hidden: false, called: null, count: 1, w: '', n: 0, c: null, last: null, said: 3, beaten: 0, t: 0, h: null, lost: {}, losses: 0, there: 0, moved: false, anchor: null, failed: 0 };
  const visits = { 1: 0, 2: 0, 3: 0, 4: 0 }, told = {}, won = new Set();
  const show = { level: 1, side: 'south', light: 0, slabs: [...SLABS], turned: 0, n: null, line: null, frame: 'idle', note: '', cells: [], bar: null, times: null, had: false, locked: false, marks: { you: 0, him: 0 }, won: [], board: 1, lines: [], notes: [], power: false, both: false };

  /** The ⁿ is there from the round on in which a word without it has lost, and only where it is needed: while he keeps his number to himself, and on the last level. */
  const raises = () => !!told.power && (s.hidden || s.level === 4);
  /** To change squares is a move of the last level, once he has said what it is for. */
  const changes = () => s.level === 4 && !!told.choice;

  /* ---------- Beats ---------- */
  let out = [];
  const put = (what, data = {}, change = {}) => { Object.assign(show, change, { power: raises(), both: changes() }); out.push({ do: what, ...data, show: structuredClone(show) }); };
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
    return { cells: list, bar: { from: p, to: p + (q - p) * i, text: `× ${i}` }, times: i, had: false };
  }
  const y = () => s.w.slice(s.c.p, s.c.q);
  /** The word is his to change, and the frame answers at once. Of an empty row it says nothing: there is no word yet, and «ΑΝΗΚΕΙ» over nothing only puzzles. */
  const writing = () => { if (!s.r) return { cells: [], bar: null, times: null, had: false, locked: false, frame: 'idle', note: '', light: 2 }; const j = judge(s.level, s.r); return { cells: written(), bar: null, times: null, had: false, locked: false, frame: j.in ? 'in' : 'out', note: verdict(s.level, s.r, j), light: 2 }; };
  const fresh = () => ({ slabs: [...SLABS], turned: 0, lines: [], notes: [], bar: null, times: null, had: false });

  /* ---------- A round from the player's square ---------- */
  function deal(again = false) {
    s.phase = 'word'; s.open = true;
    /* What regular means comes before the first number of a level that is not the first. But whoever has just heard how the game goes plays a round before that. */
    const tells = s.level > 1 && !told.regular && !s.busy; if (tells) { put('set', {}, { ...fresh(), light: 0, n: null, line: null }); told.regular = true; line(REGULAR(won.has(1) && s.before === 1)); }
    if (s.level === 4 && told.regular && once('choice')) line(CHOICE);
    s.busy = false;
    const n = s.hidden ? null : says(s.level, visits[s.level] - 1);
    put('set', {}, { ...fresh(), light: 1, frame: 'idle', note: '', ...(show.n !== n && { n: null, line: null }) });
    if (n === null) { call(s.beaten ? CALL.next(s.beaten) : CALL.unsaid); s.beaten = 0; put('set', { sound: 'lock' }, { n: null, line: null, ...slabs(0, UNSAID) }); }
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
    else if (powered(r)) { line(WON.mine(n)); call(CALL.say(n)); }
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
    const v = times(w, c, i), inside = has(level, v), note = verdict(level, v, { in: inside, n: null, w: v }), front = [...w.slice(0, s.n)].every(l => l === w[0]);
    put('solid', {}, { ...laid(i), ...slabs(3, slab.i(i)) }); put('tune', { w: v });
    call(inside ? CALL.in : level === 3 && !front ? CALL.saw : CALL.out); put('judge', { good: !inside }, { frame: inside ? 'in' : 'out', note, light: 0 });
    if (inside) loses(c.immune ? held() : missed(i), i); else wins(i, v);
  }
  function mark(who) { put('mark', { who }, { marks: { ...show.marks, [who]: show.marks[who] + 1 } }); }
  /** The word on the row with y written i times: it stays inside. */
  const still = i => { const v = times(s.w, s.c, i); return { ...laid(i), frame: 'in', note: verdict(s.level, v, { in: true, n: null, w: v }) }; };
  /** On the other square he says how often, and these three are his: 0, 2 and 3, one after the other. */
  const stays = () => { for (const i of [0, 2, 3]) put('again', { i }, { ...still(i), ...slabs(3, slab.i(i)) }); };
  /** What would have been with these numbers: he shows it, one after the other, and says so each time. What the player has said stays on his slab. */
  const would = (list, words) => { for (const i of list) { call(words(i)); put('again', { i }, { ...still(i), had: true }); } };
  /** The row is the player's again. keep: the word can still win, so it lies there as he wrote it. */
  const back = keep => { if (!keep) s.r = ''; s.c = null; put('back', {}, { ...writing(), light: 0 }); };

  /* ---------- He has won it: why ---------- */
  function loses(why, said = null) {
    const { c } = s, stuck = c?.immune && said !== null;
    s.t++; s.losses++; mark('him');
    /* No number would have helped: he shows the others, and in the end the row is again what the player has made of it. */
    if (stuck) { would([0, 2, 3].filter(i => i !== said), CALL.had); put('again', { i: said }, still(said)); }
    line(why); back(!!c && !c.immune); deal(true);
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
      return s.losses >= 4 ? [LOST.none] : [why, s.losses === 2 ? LOST.maybe : null];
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
    const { level, w, n, r } = s, x = y();
    s.t++; mark('you');
    if (powered(r)) return levelWon(i);
    line(level === 2 ? WON.front(n, w[0]) : level === 3 && !x.includes('b') && i === 0 ? WON.gone(x, v) : WON.now(level, v));
    if (level === 2 && !s.lost.cut && once('trick')) trick(n);
    s.hidden = true; s.beaten = n; back(); deal();
  }
  /** Whoever wins the second level with the word of the first has not met the cut this level is about: it is laid before him once, on another word. */
  function trick(n) {
    const w = s.w = 'ab'.repeat(Math.max(2, Math.ceil(n / 2))); s.c = { p: 0, q: 2 };
    /* None of this is a word or a number of the player, so his slabs are empty meanwhile. */
    call(CALL.what(w)); put('write', { w }, { cells: plain(w), bar: null, times: null, frame: 'in', note: verdict(2, w, judge(2, w)), slabs: [slab.n(n), ...SLABS.slice(1)] });
    put('cut', {}, { ...laid(1), had: true, frame: 'idle', note: '' }); would([0, 2, 3], CALL.then); line(WON.trick);
  }
  function levelWon(i) {
    const { level, r, w } = s, v = times(w, s.c, i), out = { ...laid(i), frame: 'out', note: verdict(level, v, { in: false, n: null, w: v }) };
    /* That more of it does not help is what the third level is about. Whoever has said 0 at once has not seen it. */
    if (level === 3 && !s.lost.misseda) { would([2], () => CALL.more); put('again', { i }, out); }
    line(WON.level[level]);
    /* The words of the proof are explained at the beginning of the second level, so before that there is none. */
    const same = told.regular && !proves(record(level, r, i, s.c.p), out);
    over(); call(same ? SAME.all : CALL.won[level]);
  }
  /** The proof, one move at a time, each with the row as it was at that move. The first time all of it, with what its signs say. After that only the lines that are other ones than the first time. → how many it has written */
  function proves({ slabs: texts, lines, notes }, out) {
    const { level, w } = s, first = told.proof, bare = { bar: null, times: null, had: false }, rows = [{ ...bare, cells: [], frame: 'idle', note: '' }, { ...bare, cells: plain(w), frame: 'in', note: verdict(level, w, judge(level, w)) }, { ...laid(1), frame: 'idle', note: '' }, out];
    const fresh = lines.map((all, k) => first ? all.filter(l => !first[k].includes(l)) : all), many = fresh.flat().length, head = first && many ? [SAME.head(many)] : [];
    texts.forEach((t, k) => {
      if (!fresh[k].length) return;
      call(PROOF[k]); put('turn', { k }, { ...rows[k], light: k + 1, slabs: show.slabs.map((t, i) => i <= k ? texts[i] : t), turned: k + 1, lines: [...first ? head : k ? [] : [PAPER], ...fresh[k]], notes: first ? [] : notes[k] });
    });
    told.proof ??= lines; put('set', {}, { ...out, slabs: [...texts], turned: 4, lines: [...head, ...fresh.flat()], notes: [] });
    return many;
  }
  function over() { won.add(s.level); s.phase = 'over'; s.open = false; put('won', {}, { won: [...won].sort(), light: 0 }); }

  /* ---------- The other square: he says the number and cuts ---------- */
  const five = n => Math.max(1, Math.min(5, n));
  function ask() {
    s.phase = 'number'; s.open = true; s.count = five(s.said); s.c = null;
    put('set', {}, { ...fresh(), n: null, line: null, frame: 'idle', note: '', cells: [], locked: false, light: 1, slabs: [slab.n(s.count), ...SLABS.slice(1)] });
  }
  function names() {
    const n = s.n = s.said = s.count;
    call(CALL.heard(n)); runs(n);
    /* The bracket begins on the first letter each time and has to be moved before it cuts: so no round is won or lost by pressing on. With n = 1 it can lie nowhere else, and then it has been chosen. */
    s.w = hisWords(n, s.there)[0]; s.c = { p: 0, q: 1 }; s.moved = only(); s.anchor = null; s.phase = 'cut';
    call(CALL.writes); lays(); put('bar', {}, bracket());
  }
  const lays = () => put('write', { w: s.w }, { cells: plain(s.w), bar: null, times: null, had: false, frame: 'in', note: verdict(4, s.w, judge(4, s.w)), light: 2, locked: true, ...slabs(1, slab.w(s.w)) });
  /** Is there but one piece he may cut? */
  const only = () => cuts(s.w, s.n).length < 2;
  const bracket = () => ({ ...laid(1), frame: 'idle', note: '', light: 3, ...slabs(2, slab.y(y())) });
  function moves(p, q) { if (p < 0 || q > s.n || q <= p) return no(); s.c = { p, q }; s.moved = true; put('bar', {}, bracket()); }
  /** His word, and if the piece holds there, the same piece in two others. So the one that is right everywhere has to be found once. */
  function cuts2() {
    if (!s.moved) return no(NO.where);
    const { n, c } = s, [, second, third] = hisWords(n, s.there++);
    for (const w of [s.w, against(n, c) ?? second, third]) {
      if (w !== s.w) { s.w = w; call(CALL.other); lays(); put('cut', {}, bracket()); } else call(CALL.three);
      put('set', {}, { light: 4 });
      const i = breaks(4, w, c); if (i === null) { stays(); continue; }
      const v = times(w, c, i);
      call(CALL.times(i)); put('solid', {}, { ...laid(i), ...slabs(3, slab.i(i)) }); put('tune', { w: v });
      call(CALL.out); put('judge', { good: false }, { frame: 'out', note: verdict(4, v, { in: false, n: null, w: v }), light: 0 }); mark('him');
      line(n === 1 ? THERE.one : c.p ? THERE.back(v) : [THERE.front(v), THERE.leave, THERE.only][Math.min(2, s.failed++)]);
      return ask();
    }
    call(CALL.holds); put('judge', { good: true }, { frame: 'in', light: 0 }); mark('you'); finds();
  }
  function finds() { const [a, b, c] = WON.found; line(a); put('line', { text: b, seams: true }); put('express', {}, { board: 'over' }); line(c); over(); call(CALL.won[4]); }

  /* ---------- Levels, squares, coming and going ---------- */
  function begin(level) {
    const again = visits[level] > 0;
    if (s.side === 'north') { call(CALL.home); walk('south'); }
    if (s.level !== level) s.before = s.level;
    visits[level]++;
    /* On the third level nobody who has the ⁿ goes through the round with a number again: it would be the same work a third time. */
    Object.assign(s, { level, r: '', hidden: level === 3 && !!told.power, beaten: 0, called: null, c: null, last: null, t: 0, h: null, lost: {}, losses: 0, there: 0, failed: 0, open: true });
    put('level', {}, { ...fresh(), level, board: level, n: null, line: null, frame: 'idle', note: '', cells: [], locked: false, marks: { you: 0, him: 0 }, light: 0 });
    s.busy = once('game'); if (s.busy) line(GAME); else if (level > 1 && told.regular) { if (again) call(CALL.again(level)); line(BEGINS[level]); return deal(); }
    if (again) call(CALL.again(level));
    deal();
  }
  const whole = () => LEVELS.every(k => won.has(k)), next = () => s.level < 4 ? s.level + 1 : LEVELS.find(k => !won.has(k)) ?? 1;
  function walk(side) { s.side = side; s.c = null; put('walk', {}, { side, ...fresh(), cells: [], n: null, line: null, frame: 'idle', note: '', locked: false, light: 0 }); }

  const m = {
    get phase() { return s.phase; }, get side() { return s.side; }, get level() { return s.level; }, get seated() { return s.seated; }, get show() { return show; }, get won() { return [...won]; }, get word() { return s.r; }, get begun() { return visits[1] + visits[2] + visits[3] + visits[4] > 0; },
    get all() { return whole(); }, get cut() { return s.c && { ...s.c }; }, get plain() { return s.w; }, get number() { return s.n; }, get can() { return changes() && ROUND.includes(s.phase); },
    stand: act(() => {
      s.seated = true;
      if (s.phase === 'over') { if (s.level === 4 && whole()) call(CALL.all); return; }
      if (s.phase !== 'idle') return void call(CALL.on);
      if (!m.begun) return begin(1);
      call(CALL.on); if (s.side === 'north') ask(); else deal();
    }),
    /* Whoever gets up after the last level leaves an empty row and everybody's own square: it can begin again. */
    rise: act(() => {
      s.seated = false; if (ROUND.includes(s.phase)) call(CALL.wait);
      else if (s.phase === 'over' && s.side === 'north') { s.side = 'south'; s.c = null; put('set', {}, { side: 'south', ...fresh(), cells: [], n: null, line: null, frame: 'idle', note: '', locked: false, marks: { you: 0, him: 0 }, light: 0 }); }
    }),
    away: act(() => {
      s.seated = false; if (!ROUND.includes(s.phase)) return;
      s.phase = 'idle'; s.c = null; s.w = '';
      put('set', {}, { ...fresh(), n: null, line: null, frame: 'idle', note: '', cells: s.side === 'south' ? written() : [], locked: false, light: 0 });
    }),
    offers: level => !s.open && (level === 1 || won.has(level - 1)),
    choose: act(level => { s.seated = true; begin(level); }),
    swap: act(() => {
      if (!m.can) return no();
      if (s.phase === 'times' || s.phase === 'cut') call(CALL.drop);
      s.r = ''; if (s.side === 'south') { if (!s.losses && once('early')) call(CALL.early); walk('north'); if (once('there')) line(THERE.rules); else call(CALL.asYouLike); ask(); } else { call(CALL.home); walk('south'); deal(); }
    }),
    go: act(() => { if (s.phase === 'over') begin(next()); else ({ word: give, times: answers, number: names, cut: cuts2 })[s.phase]?.(); }),
    press: act(way => {
      const d = { left: -1, right: 1 }[way];
      if (s.phase === 'word') {
        if (way === 'down') { if (!s.r) return no(); s.r = s.r.slice(0, -1); return put('wipe', {}, writing()); }
        if (way === 'up') {
          if (!raises()) return no(); if (!s.r) return no(NO.alone);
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
      const none = { big: '', off: true, cross: null, middle: '', swap: m.can ? KEYS.swap[s.side] : '' };
      if (s.phase === 'word') return { ...none, big: BIG.give, off: false, cross: { left: KEYS.a, right: KEYS.b, up: raises() ? KEYS.power : '', down: KEYS.wipe } };
      if (s.phase === 'times') return { ...none, big: s.count === 1 ? BIG.one : BIG.say(s.count), off: s.count === 1, cross: { left: KEYS.less, right: KEYS.more, up: '', down: '' }, middle: `× ${s.count}` };
      if (s.phase === 'number') return { ...none, big: BIG.say(s.count), off: false, cross: { left: KEYS.less, right: KEYS.more, up: '', down: '' }, middle: String(s.count) };
      if (s.phase === 'cut') return { ...none, big: s.moved ? BIG.cut : BIG.where, off: !s.moved, cross: only() ? { left: '', right: '', up: '', down: '' } : { left: KEYS.left, right: KEYS.right, up: KEYS.longer, down: KEYS.shorter } };
      if (s.phase === 'over') return { ...none, big: whole() && next() === 1 ? BIG.again : BIG.level(next()), off: false };
      return none;
    },
    task(looking = false, touch = false) {
      const there = s.side === 'north', stands = s.hidden ? null : says(s.level, Math.max(0, visits[s.level] - 1)), again = whole() && next() === 1, shown = looking && s.seated, over = s.phase === 'over' && !shown;
      const text = shown ? (there ? TASK.holds : TASK.look) : over && !s.seated ? (again ? TASK.standAgain : TASK.standNext) : over ? (again ? (touch ? TASK.againTouch : TASK.again) : (touch ? TASK.nextTouch : TASK.next)(next())) : !s.seated ? (s.open ? TASK.back : TASK.stand)
        : s.phase === 'word' ? (m.can && s.losses ? TASK.choice : stands === null ? TASK.hidden : TASK.word(stands)) : s.phase === 'times' ? TASK.times : s.phase === 'number' ? TASK.number : s.phase === 'cut' ? TASK.cut(s.n) : TASK.stand;
      const at = over ? 4 : { word: stands === null ? 0 : 1, times: 3 }[s.phase] ?? 0;
      const all = over && again, last = s.level === 4 && !over;
      return { text: typeof text === 'function' ? text(next()) : text, want: all ? TASK.all.want : TASK.want[s.side], why: all ? TASK.all.why : last ? TASK.last : TASK.why, done: there || all ? null : at };
    }
  };
  /** Every cut the player may lay now, for whoever tries all of them. */
  m.may = () => s.phase === 'cut' ? cuts(s.w, s.n) : [];
  return m;
}

/* The head of the crane (docs/script-mountain.md, «Το γεφύρι»): what comes out of the rules on its board, which of them is wrong, by the name of a row of the script, and what the crane builds
   until one sees it. And the two questions of the cable car. No picture and no words: those are bridge.js, deck.js and lines.js. test/mountain-check.test.js asks about every likely board and many
   thousands of the others, carries out each plan once more by itself, and holds every sentence of Δέσπω against what stands there then.

     judge(rules, stage) → { ok, row, kind, word, sign, letter, line, fix, steps, end }          a millisecond or two: ask after every sign
       rules    [{ sign: 'S', body: ['a', 'S', 'b'] | [] (ε) | null (nothing there yet), open }…], all lines of the board, in any order: slab.rules()       stage   'pairs' 'middle' 'pieces' (STAGES)
                open: false: the line is given. It may be left out: it only says whose fault it is if he has written the same as stands in a given line
       ok       they make every word of the stage and no other. Then steps is how they make its goal, and all from row to fix is null
       row      the name of what Δέσπω says: a line of the table of this stage (ROWS). Where that has two sentences, sign or letter says which
       sign     S, D or Y: whose lines are wrong. noStop with S: every line of S has an S in it. With D or Y: that one never goes          letter   in noMate, which stones have no mate: 'a' 'b' 'c'
       kind     'extra'     word comes out and must not        'missing'   word is right and never comes out        Always the shortest. One that is missing has a pair, 'ab' and not 'd', as long as one
                            with a pair is missing, and is one of the second arch if Y is to blame. '' (ε) only when no other is missing. Longer than 15 letters: its beginning, with … at the end
                'endless'   no word ever comes out, because sign never goes         'empty'   the crane comes to sign, and no line says what to put there. word is null in both
       line     the one that has to change, for slab.blame(): the one that does the harm, or an empty one of this sign, if that is all that is missing. null: there is no line for this sign yet
       fix      what he built stands, and with this it is right: [{ line, body }…], for slab.rewrite(). Δέσπω writes it herself, and the story goes on as if he had. Always in atLeast (his line becomes ε) and
                atLeastPair (D), and in the third step in twoByTwo and onlyHere (the lines of Y become bYc and ε, whichever of them are not so already). Otherwise null
       steps    what the crane does, from S alone up to the moment where one sees it: [{ sign, line, space, lay, boards, over }…]. None at all only if S itself has no rule yet
                space    [from, to): the places under the board that goes up. S hangs over [0, 9) in the first two stages, over [0, 13) in the third
                lay      [{ letter, place }…] in the order in which they are set: from both feet in turn, towards the middle
                boards   [{ sign, space }…] that hang there instead, on the way over. from may be to: no place is left, and a thin board hangs between two stones. Many at once only for rules like S → bSSSS
                over     more than fits: a fourth pair, a fourth flat stone, a third pair in the second arch. These go on top of what is there, so places come twice. Only the last steps are:
                         up to three if it does not stop, otherwise one
       end      { how, places: [those that fall] }, for room.bridge.fall(). Nothing falls: 'stands' the opening is full (in stage pairs: three pairs) · 'gap' a hole is left, or a board still hangs
                'drop' they have no mate, or they stand on a flat one · 'lean' the whole arch, two on one side and one on the other · 'air' both on the same side, nobody holds them ·
                'turned' at the foot of the others · 'pile' too many

     Where a stone goes: what stands before the capital of a rule to the beginning of its space, what stands after it to the end. A rule without a capital parts where the stones of the other foot
     begin: ab is a | b. What S makes in the third stage is laid out over both openings, the first piece over the first one.
     How far it builds: three pairs, three flat stones, two pairs, if the rules can do that, otherwise as much as they can. Where a wrong word is named (other) it builds that word and nothing else.

     STAGES   { pairs, middle, pieces }, each { language, goal: 'aaabbb', places: 9 | 13, signs: the buttons (c only from when the lines of Y are there), hand: the signs whose lines he writes,
                right: the board as it should be, as rules }          ROWS   the names, table by table, in the order of the script

     stairs(expression) → { ok, row, word }     is it all words over {a, b} with an a in the third place from the end? expression: the text, or its signs one by one. word: the shortest that is
                wrong or missing, null when there is nothing to read. No longer than 8 letters as long as he has no more than 14 signs, so it fits on the rope
     rope(row, works = true) → { balance, stairs, order, row }     what hangs there, the first letter the farthest away: the two lamps, whether all weights hang before the cabins, and the line of
                Μήτσος. works: the machine for the ladder does. As long as it does not, its lamp stays dark, and row is 'ready' where it will be 'both' */
import { differ, isEmpty as none, product } from '../../../theory/automata.js';
import { isEmpty, tree, words } from '../../../theory/grammar.js';
import { parse, toNFA } from '../../../theory/regex.js';

export const ROWS = {
  pairs: ['empty', 'noStop', 'noMate', 'beside', 'one', 'noPair', 'lean', 'turned', 'twoByTwo', 'onlyHere', 'atLeast', 'other'],
  middle: ['empty', 'kept', 'noFlat', 'noStop', 'under', 'one', 'atMost', 'twoByTwo', 'onlyHere', 'atLeast', 'atLeastPair', 'other'],
  pieces: ['empty', 'swapped', 'onePiece', 'noStop', 'noMate', 'beside', 'one', 'noPair', 'lean', 'turned', 'copied', 'twoByTwo', 'onlyHere', 'atLeast', 'other'],
  stairs: ['blank', 'unread', 'last', 'second', 'fourth', 'anywhere', 'fromStart', 'three', 'otherShort', 'otherWeight', 'otherMissing'],
  rope: ['nothing', 'order', 'weights', 'cabins', 'onlyLadder', 'short', 'weightAtLadder', 'ready', 'both']
};

/* ---------- The words ----------
   A word that stands is three numbers: n pairs a … b in the first arch, m flat stones d in its middle, k pairs b … c in the second arch */
const PIER = 9, LONG = 15, capital = s => /^[A-Z]$/.test(s);
const word = ({ n = 0, m = 0, k = 0 }) => 'a'.repeat(n) + 'd'.repeat(m) + 'b'.repeat(n + k) + 'c'.repeat(k);
function size(w) { const [, a, d, b, c] = /^(a*)(d*)(b*)(c*)$/.exec(w) ?? []; return a !== undefined && b.length === a.length + c.length ? { n: a.length, m: d.length, k: c.length } : null; }

/* What each sign is to make. S is all of it, so that depends on the stage. */
const MAKES = { X: s => !s.k, D: s => !s.n && !s.k, Y: s => !s.n && !s.m };
const fine = (w, stage, z = 'S') => { const s = size(w); return !!s && (z === 'S' ? stage.S : MAKES[z])(s); };
/* What the crane likes to build, the best first. A bridge with pairs and flat stones shows more than one without, and of three pairs in the second arch the third is too many: one sees that. */
const N = [3, 2, 1], M = [3, 2, 1, 4, 5, 6, 7, 8, 9], K = [2, 1, 3, 0];
const WISH = [[N, M], [N, [0]], [[0], M], [[0], [0]]].flatMap(([ns, ms]) => ns.flatMap(n => ms.flatMap(m => 2 * n + m > PIER ? [] : K.map(k => ({ n, m, k })))));

function stage(language, goal, signs, right, S) {
  const every = [];
  for (let n = 0; 2 * n <= LONG; n++) for (let m = 0; 2 * n + m <= LONG; m++) for (let k = 0; 2 * n + m + 2 * k <= LONG; k++) if (n + m + k && S({ n, m, k })) every.push(word({ n, m, k }));
  return { language, goal, signs, hand: signs.filter(s => capital(s) && s !== 'X'), places: goal.length > PIER ? 13 : PIER, right: right.map(r => ({ sign: r[0], body: [...r.slice(2)] })), S, every: every.sort((a, b) => a.length - b.length || (a < b ? -1 : 1)) };
}
export const STAGES = {
  pairs: stage('a^nb^n', 'aaabbb', ['a', 'b', 'S', 'ε'], ['S→aSb', 'S→'], s => !s.m && !s.k),
  middle: stage('a^nd^mb^n', 'aaadddbbb', ['a', 'b', 'd', 'S', 'D', 'ε'], ['S→aSb', 'S→D', 'D→dD', 'D→'], s => !s.k),
  pieces: stage('a^id^mb^{i+k}c^k', 'aaadddbbbbbcc', ['a', 'b', 'c', 'S', 'X', 'Y', 'ε'], ['S→XY', 'X→aXb', 'X→D', 'D→dD', 'D→', 'Y→bYc', 'Y→'], () => true)
};

/* ---------- One rule is carried out ----------
   What the crane builds is a syntax tree of grammar.js, { symbol, rule: the line, children }. A capital without children is a board that keeps hanging */
const board = k => capital(k.symbol), read = n => n.word ??= n.children ? n.children.map(read).join('') : board(n) ? '' : n.symbol, need = kids => kids.reduce((sum, k) => sum + read(k).length, 0);
/* The two openings, and both of them where S itself still hangs over the pier: which stones stand at their feet, and what lies in the middle. A sign brings its own stones, wherever its board hangs. */
const NEAR = { from: 0, to: PIER, left: 'a', right: 'b', flat: 'd' }, FAR = { from: PIER, to: 13, left: 'b', right: 'c' }, BOTH = { from: 0, to: 13, left: 'a', right: 'c' };
const FEET = { X: { left: 'a', right: 'b', flat: 'd' }, Y: { left: 'b', right: 'c', flat: undefined } };

/** Where a rule without a capital parts. If it begins with stones of the other foot, they go to this one all the same: ba is b | a. */
function parts(signs, { left, flat = left }) {
  const ours = s => s === left || s === flat, n = signs.findIndex(s => !ours(s));
  return n ? n < 0 ? signs.length : n : Math.max(0, signs.findIndex(ours));
}
/** How many signs of S → … belong to the first opening. What stands between a and b does, what stands between b and c does not, and a b before Y is the mate of a c behind it. */
function cut(signs) {
  const ends = signs[0] + signs.at(-1), far = signs.findIndex(s => s === 'c' || s === 'Y'), caps = signs.flatMap((s, i) => capital(s) ? [i] : []);
  if (far < 0 && caps.length < 2 || ends === 'ab') return signs.length; if (ends === 'bc') return 0;
  let c = far < 0 ? signs.length : far;
  if (far >= 0) for (let i = signs[far] === 'Y' ? far + 1 : far; signs[i] === 'c' && signs[c - 1] === 'b'; i++) c--;
  if (caps.length > 1 && (!c || c === signs.length)) { c = caps[0] + 1; while (c < caps[1] && signs[c] === (signs[caps[0]] === 'Y' ? 'c' : 'b')) c++; }
  return c;
}
/** What a rule brings into one opening. */
function lay(kids, from, to, at, out) {
  const first = kids.findIndex(board), k = first < 0 ? parts(kids.map(k => k.symbol), at) : first, end = first < 0 ? k : kids.findLastIndex(board) + 1, left = kids.slice(0, k), mid = kids.slice(k, end), right = kids.slice(end);
  const inside = p => Math.max(at.from, Math.min(at.to - 1, p)), hung = mid.filter(board), room = to - from - kids.length + hung.length, spare = Math.max(0, room - need(hung));
  if (room < 0) out.over = true;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (i < left.length) out.lay.push({ letter: left[i].symbol, place: inside(Math.min(from + i, to - 1)) });
    if (i < right.length) out.lay.push({ letter: right.at(-1 - i).symbol, place: inside(Math.max(to - 1 - i, from)) });
  }
  /* Between them each board gets the places that it will need. What is left over the arches share, flat stones move together. */
  const arches = hung.filter(k => k.symbol !== 'D'), share = arches.length ? arches : hung.slice(-1), part = i => Math.floor(spare * i / share.length);
  let p = Math.min(from + left.length, Math.max(from, to - right.length)), rest = Math.max(0, room);
  for (const kid of mid) {
    if (!board(kid)) { out.lay.push({ letter: kid.symbol, place: inside(p++) }); continue; }
    const i = share.indexOf(kid), wide = Math.min(rest, need([kid]) + (i < 0 ? 0 : part(i + 1) - part(i)));
    const space = [p, p + wide].map(p => Math.min(p, at.to)), where = at !== BOTH ? at : space[1] <= PIER ? NEAR : space[0] >= PIER ? FAR : BOTH;
    out.boards.push({ kid, space, at: where === BOTH ? BOTH : { ...where, ...FEET[kid.symbol] } }); p += wide; rest -= wide;
  }
}
function put(kids, [from, to], at) {
  const out = { lay: [], boards: [], over: false }, signs = kids.map(k => k.symbol), c = cut(signs);
  if (at !== BOTH || signs.includes('S')) lay(kids, from, to, at, out);
  else { lay(kids.slice(0, c), from, PIER, NEAR, out); lay(kids.slice(c), PIER, to, FAR, out); }
  return out;
}

/* ---------- What stands ----------
   at[place]: the letter of the stone that is there */
/** What falls: whatever is not a pair with one stone at each foot, one after the other from the edge on, or a flat stone beside them. pairs: how many hold in the first arch. */
function holds(at) {
  const ok = new Set(); let pairs = 0;
  for (const { from, to, left, right, flat } of [NEAR, FAR]) {
    let p = from, q = to - 1;
    for (; p < q && at[p] === left && at[q] === right; p++, q--) { ok.add(p).add(q); if (!from) pairs++; }
    if (flat) { for (let i = p; i <= q && at[i] === flat; i++) ok.add(i); for (let i = q; i >= p && at[i] === flat; i--) ok.add(i); }
  }
  return { pairs, falls: at.flatMap((c, p) => c && !ok.has(p) ? [p] : []) };
}
const stones = (at, { from, to }) => at.flatMap((c, p) => c && p >= from && p < to ? [p] : []), stands = (at, stage) => stones(at, BOTH).length === stage.goal.length && !holds(at).falls.length;
/** How it comes down when no row says it. */
function fall(at, falls) {
  const { left: L, right: R, ...o } = falls[0] < PIER ? NEAR : FAR, w = stones(at, o).map(p => at[p]).filter(c => c !== 'd').join(''), n = w.split(L).length, k = w.split(R).length;
  return new Set(w).size < 2 || falls.every(p => at[p] === 'd') ? 'drop' : n + k < w.length + 2 || w[0] === R || w.at(-1) === L ? 'turned' : w.lastIndexOf(L) < w.indexOf(R) && n !== k ? 'lean' : 'air';
}

/** The crane carries out a tree, always at the first board on the way over. heap: how many steps it goes on when no more fits. */
function plan(root, stage, heap = 1) {
  const at = [], steps = [], todo = [{ kid: root, space: [0, stage.places], at: stage.places > PIER ? BOTH : NEAR }];
  let over = false;
  while (todo.length) {
    const { kid, space, at: where } = todo.shift(); if (!kid.children) continue;
    const s = put(kid.children.filter(k => k.symbol), space, where), then = [...at];
    for (const { letter, place } of s.lay) then[place] = letter;
    over ||= s.over || holds(then).pairs > 3;
    if (over && !heap--) break;
    if (!over) at.splice(0, Infinity, ...then);
    steps.push({ sign: kid.symbol, line: kid.rule, space, lay: s.lay, boards: s.boards.map(({ kid, space }) => ({ sign: kid.symbol, space })), over }); todo.unshift(...s.boards);
  }
  return { steps, at, over, falls: holds(at).falls };
}

/* ---------- The board ---------- */
/** a…a S b…b, as many on both sides: how many pairs this rule sets each time. */
const pairs = ({ sign, body }) => { const i = body.indexOf(sign), { left, right } = sign === 'Y' ? FAR : NEAR; return i > 0 && body.length === 2 * i + 1 && body.every((s, j) => s === (j < i ? left : j > i ? right : sign)) ? i : 0; };

function study(rules, stage) {
  const from = z => ({ start: z, rules: rules.map(r => [r.sign, r.body]) }), alphabet = stage.signs.filter(s => /[a-d]/.test(s)), kept = new Map(), met = new Set(['S']);
  const of = z => rules.flatMap((r, line) => r.sign === z && r.body ? [{ ...r, line }] : []), dead = z => isEmpty(from(z));
  for (const z of met) for (const r of of(z)) for (const s of r.body) if (capital(s)) met.add(s);
  /** The words that a sign makes, the shortest first. If they are all longer than LONG, only the first. */
  function made(z = 'S') {
    if (!kept.has(z)) { const all = words(from(z), LONG, { limit: 1000, alphabet }); kept.set(z, all.length ? all : words(from(z), 255, { limit: 1, alphabet })); }
    return kept.get(z);
  }
  /** How the crane builds this word out of a sign, and the best that it can make of it. */
  const way = (w, z = 'S') => tree(from(z), w);
  function best(z = 'S', fits = () => true) { const has = new Set(made(z)), s = WISH.find(s => has.has(word(s)) && fine(word(s), stage, z) && fits(s)); return way(s ? word(s) : made(z).find(Boolean) ?? '', z); }
  /** The lines of this sign that are not as on the right board, each with what is still missing there: [{ line, body }…]. */
  function change(z) {
    const key = r => r.body && (z === 'D' ? r.body.toSorted() : r.body).join(''), mine = rules.flatMap((r, line) => r.sign === z ? [line] : []), right = stage.right.filter(r => r.sign === z);
    /* A line that is right takes its place there: first one that is given, then whoever stands at the same height, then any. */
    const claim = (line, i) => i >= 0 && right[i] && key(rules[line]) === key(right[i]) && ((right[i] = null), true), any = line => claim(line, right.findIndex(r => r && key(r) === key(rules[line])));
    const rest = mine.filter(line => rules[line].open !== false || !any(line)).filter(line => !claim(line, mine.indexOf(line))).filter(line => !any(line)), left = right.filter(Boolean);
    return rest.map((line, i) => ({ line, body: [...left[i].body] }));
  }
  /** The one to blame: one that is still empty, or else the first. */
  const blame = z => { const rest = change(z); return (rest.find(r => !rules[r.line].body) ?? rest[0])?.line ?? null; };
  return { rules, stage, of, met, dead, made, way, best, change, blame };
}

/** Every word of the stage comes out, and no other. */
const right = ({ made, stage }) => { const all = made(); return all.length > stage.every.length && all.every(w => fine(w, stage)); };

/* ---------- What is wrong ----------
   Each of these gives { row, kind, word, sign, letter, line, fix, root: what the crane builds, heap }, or null */

/** The crane carries out a rule. inner: what comes in place of its i-th sign. other(s, j): what is known of its other capitals. */
const node = (r, i, inner, other = () => null) => ({ symbol: r.sign, rule: r.line, children: r.body.map((s, j) => j === i ? inner : capital(s) && other(s, j) || { symbol: s }) });

/** S → aSb and S → dS: nothing ever ends here, but one sees something else first. A pair, a flat stone, and the next pair stands on it. */
function under({ stage, of, dead, made, best }) {
  const mine = of('S'), pair = mine.find(pairs), road = dead('D') ? [] : made('D').filter(w => w && fine(w, stage, 'D')), rest = r => r.body.filter(s => s !== 'd' && s !== 'D');
  const flat = pair && dead('S') && mine.find(r => (r.body.includes('d') || r.body.includes('D') && road.length) && (rest(r).join() === 'S' || pairs({ sign: 'S', body: rest(r) }))); if (!flat) return null;
  const set = (r, inner) => node(r, r.body.indexOf('S'), inner, s => s === 'D' && road.length ? best(s, w => w.m === road[0].length) : null), root = set(pair, set(flat, set(pair, { symbol: 'S' })));
  return plan(root, stage, 0).falls.length ? { row: 'under', kind: 'endless', sign: 'S', line: flat.line, root, heap: 0 } : null;
}

/** No word ever comes out. The way leads from S to the sign that has no rule, or to one that comes back with every rule. */
function stuck({ of, dead, best, blame, stage }) {
  if (!dead('S')) return null;
  const path = []; let z = 'S', loop = null;
  while (!loop) {
    const mine = of(z), out = mine.find(r => !r.body.includes(z)), again = path.findIndex(r => r.sign === z);
    if (!mine.length) break;
    if (again >= 0) loop = path.splice(again);
    else if (!out) { const r = mine.find(r => !r.body.every(capital)) ?? mine[0]; loop = [{ ...r, to: r.body.indexOf(z) }]; }
    else { const to = out.body.findIndex(s => capital(s) && dead(s)); path.push({ ...out, to }); z = out.body[to]; }
  }
  /* What comes before it on the way over is built first, and before a sign becomes another one it sets its pairs. */
  const before = r => r.body.map((s, i) => i < r.to && capital(s) && !dead(s) ? best(s, w => w.n + r.body.slice(0, i).filter(c => c === 'a').length < 4) : null), step = (inner, r) => { r.first ??= before(r); return node(r, r.to, inner, (_, i) => r.first[i]); };
  const set = (sign, root) => { const r = of(sign).find(pairs); if (r) for (let i = pairs(r); i <= (sign === 'Y' ? 2 : 3); i += pairs(r)) root = node(r, r.body.indexOf(sign), root); return root; };
  let root = { symbol: loop ? loop[0].sign : z };
  /* As often as it takes until nothing fits any more. If it sets no stones, three times. */
  if (loop) for (let i = 3 + (read(loop.reduceRight(step, root)) ? stage.places : 0); i; i--) root = loop.reduceRight(step, root);
  if (loop?.length > 1) { root = set(loop[0].sign, root); z = loop.find(r => r.sign !== 'S').sign; }   /* S → DD, D → S: S does become D, but D never goes */
  return { row: loop ? 'noStop' : 'empty', kind: loop ? 'endless' : 'empty', sign: z, line: blame(z), root: path.reduceRight((root, r) => set(r.sign, step(root, r)), root), heap: 3 };
}

/** The way down to the piece that is wrong although everything in it is right: its rule does the harm. */
function fault(n, stage, path = []) {
  for (const k of n.children) if (k.children) { const f = fault(k, stage, [...path, n]); if (f) return f; }
  return fine(read(n), stage, n.symbol) ? null : [...path, n];
}
/** The row for a rule of S or Y (z) with at most one capital that makes something wrong out of right pieces, by where its stones go. */
function blunder(z, signs, at) {
  const { left: L, right: R } = at, i = signs.findIndex(capital), k = i < 0 ? parts(signs, at) : i, u = signs.slice(0, k), v = signs.slice(i < 0 ? k : k + 1), only = (side, c) => side.every(s => s === c);
  if (at === FAR && signs.includes('a')) return 'copied';
  if (only(u, L) && only(v, R)) return !u.length || !v.length ? 'noMate' : u.length + v.length === 3 ? 'lean' : null;
  return only(u, R) && only(v, L) ? 'turned' : signs[i] === z && !(u.length && v.length) ? 'beside' : null;
}
/** The same without the boards of which nothing comes: they keep hanging, for nobody waits until the crane has taken away seven of them one by one. */
const quick = n => read(n) && n.children ? { ...n, children: n.children.map(quick) } : board(n) ? { symbol: n.symbol } : n;
/** A word comes out that must not. */
function wrong({ stage, made, way, best }) {
  const extra = made().find(w => !fine(w, stage)); if (extra === undefined) return null;
  const root = way(extra), path = fault(root, stage), bad = path.at(-1), z = bad.symbol, signs = bad.children.map(k => k.symbol).filter(Boolean), at = z === 'Y' ? FAR : NEAR;
  const found = { row: 'other', kind: 'extra', word: extra, sign: z, line: bad.rule, root: plan(root, stage).steps.length > 16 ? quick(root) : root };
  if (stage === STAGES.middle) {
    /* Without its flat stones the word would be right, and at one of the feet a pair stands on them */
    const { at } = plan(root, stage), seen = Array.from({ length: PIER }, (_, p) => at[p] ?? '.').join('');
    return size(read(bad).replaceAll('d', '')) && /^\w*d+a|bd+\w*$/.test(seen) ? { ...found, row: 'under' } : found;
  }
  const row = (stage === STAGES.pairs || z === 'Y') && signs.filter(capital).length < 2 && blunder(z, signs, at); if (!row) return found;
  /* The rule does its work as often as there is room for it. And in the second arch one sees it best when the first one stands. */
  const own = signs.indexOf(z), often = t => t ? { ...bad, children: bad.children.map((k, i) => i === own ? often(t - 1) : k) } : bad.children[own], a = signs => signs.filter(k => k.symbol === 'a').length;
  for (let t = own < 0 || row === 'lean' || row === 'beside' ? 1 : at === FAR ? 2 : 3; t; t--) {
    const it = own < 0 ? bad : often(t), all = it.symbol === 'S' ? it : { ...root, children: root.children.map(k => k === path[1] ? it : k.symbol === 'X' ? best('X', s => s.n + a(root.children) < 4) : k) }, p = plan(all, stage, 0);
    if (p.over && t > 1) continue;
    const fell = new Set(p.falls.map(i => p.at[i])), seen = p.steps.some(s => s.line === bad.rule && (z === 'S' || s.space[0] >= PIER));
    /* «Οι a μπήκαν χωρίς b»: more than one, and nothing else falls. If one cannot see here what the row says, it is not said. */
    const shown = seen && (z === 'S' || p.falls[0] >= PIER) && p.falls.length > (row === 'noMate' || row === 'turned') && (row !== 'noMate' || fell.size === 1);
    return shown ? { ...found, row, root: all, heap: 0, letter: row === 'noMate' ? [...fell][0] : null } : found;
  }
}
/** S → YX: what belongs to the second opening is built at our bank. */
function swapped({ stage, of, best }) {
  const [r] = of('S'), y = r.body.indexOf('Y'), x = r.body.indexOf('X'); if (y < 0 || x < y || cut(r.body) <= y) return null;
  const far = best('Y', s => s.k < 3), root = node(r, y, far, (_, i) => i === x && !read(far) ? best('X', s => 2 * s.n + s.m < 5) : null), { at } = plan(root, stage, 0);
  return stones(at, NEAR).some(p => at[p] === 'c') || stones(at, FAR).some(p => at[p] === 'a') ? { row: 'swapped', sign: 'S', line: r.line, root, heap: 0 } : null;
}

/** Right words come out, but one is missing. */
function lacks({ rules, stage, of, met, made, way, best, change, blame }) {
  if (!made().some(w => fine(w, stage))) return null;
  const has = new Set(made()), missing = z => { const lost = stage.every.filter(w => !has.has(w) && fine(w, stage, z)); return lost.find(w => w.includes('b')) ?? lost[0] ?? (has.has('') ? null : ''); }, miss = missing('S'); if (miss === null) return null;
  const root = best('S', s => !plan(way(word(s)), stage).falls.length), { at, falls } = plan(root, stage), full = stands(at, stage), sizes = made().flatMap(w => size(w) ?? []), some = f => sizes.some(f), got = size(at.filter(Boolean).join('')) ?? {};
  /* If the second arch is to blame, the word is one of its own: bbcc says more there than the shortest bridge of all. */
  const answer = (row, sign, fix = null) => ({ row, kind: 'missing', word: sign === 'Y' && missing('Y') || miss, sign, line: fix ? fix[0].line : blame(sign), fix, root });
  if (falls.length) return answer('other', 'S');          /* S → aY: the two halves of one word stand in two openings */
  if (stage !== STAGES.middle && !some(s => s.n || s.m || s.k)) return answer('noPair', stage === STAGES.pieces && of('S')[0].body.length ? 'Y' : 'S');
  if (stage === STAGES.middle && got.n === 3 && !some(s => s.m)) return met.has('D') ? answer('noFlat', 'D') : answer('kept', 'S');
  if (stage === STAGES.pieces) { const near = stones(at, NEAR).length, far = stones(at, FAR).length; if (near === PIER && !far && !met.has('Y') || far === 4 && !near && !met.has('X')) return answer('onePiece', 'S'); }
  /* It stands, and with these lines instead of his it makes every word: then Δέσπω may write them. */
  const mends = fix => right(study(rules.map((r, i) => ({ ...r, body: (fix.find(f => f.line === i) ?? r).body })), stage));
  if (full) for (const [line, { sign, body }] of rules.entries()) {
    if (body?.length && !body.some(capital) && mends([{ line, body: [] }])) return answer('atLeast', sign, [{ line, body: [] }]);
    if (stage === STAGES.middle && sign === 'S' && !some(s => !s.n) && body?.join('') !== 'aSb' && mends([{ line, body: ['D'] }])) return answer('atLeastPair', sign, [{ line, body: ['D'] }]);
  }
  /* What this step is about, how many of them fill the opening, and how many Δέσπω wants tomorrow. */
  const [d, z, most, next] = stage === STAGES.pairs ? ['n', 'S', 3, 5] : stage === STAGES.middle ? ['m', 'D', 3, 5] : ['k', 'Y', 2, 3], sign = met.has(z) ? z : 'S';
  if (stage === STAGES.middle ? got.n === 3 : sign === z) {
    const more = n => some(s => s[d] > n), odd = some(s => s[d] % 2), both = stage === STAGES.pieces ? change(z) : null;
    if (z === 'Y' && !more(0)) return answer('noPair', sign);
    if (got[d] === 1 && !more(1)) return answer('one', sign);
    /* The whole bridge stands, so he passes: she writes both lines. Not if they are not all that is wrong. */
    if (!both || full && mends(both)) {
      if (got[d] === 2 && !odd && (z !== 'Y' || more(2))) return answer('twoByTwo', sign, both);
      if (stage === STAGES.middle && got.m === 2 && !more(2)) return answer('atMost', sign);
      if (full && got[d] === most && !some(s => s[d] === next)) return answer('onlyHere', sign, both);
    }
  }
  return answer('other', stage.hand.find(z => blame(z) !== null));
}

const HOW = { empty: 'gap', noMate: 'drop', lean: 'lean', beside: 'air', turned: 'turned', copied: 'turned', swapped: 'turned', under: 'drop' };
export function judge(rules, name) {
  const stage = STAGES[name], b = study(rules, stage);
  let f = stage === STAGES.middle && under(b) || stuck(b);
  if (!f) {
    /* A wrong word that does not fit is no picture of anything, as long as there is something else to say. But he does not pass with it. */
    const extra = wrong(b), small = extra && (extra.row !== 'other' || !plan(extra.root, stage).over), lost = small ? null : lacks(b), first = extra && (!lost || lost.fix) ? extra : lost, turn = first && stage === STAGES.pieces && swapped(b);
    f = !first ? { root: b.way(stage.goal) } : turn ? { ...turn, kind: first.kind, word: first.word } : first;
  }
  const { row = null, kind = null, word = null, sign = null, letter = null, line = null, fix = null } = f, { steps, at, falls } = plan(f.root, stage, f.heap), heap = steps.flatMap(s => s.over ? s.lay.map(l => l.place) : []);
  const how = row === 'noStop' || heap.length && !falls.length ? 'pile' : !falls.length ? stands(at, stage) ? 'stands' : 'gap' : HOW[row] ?? fall(at, falls);
  const places = how === 'gap' ? [] : how === 'lean' ? stones(at, falls[0] < PIER ? NEAR : FAR) : [...new Set([...falls, ...heap])].sort((a, b) => a - b);
  return { ok: !row, row, kind, word: word?.length > LONG ? `${word.slice(0, 12)}…` : word, sign, letter, line, fix, steps, end: { how, places } };
}

/* ---------- The cable car ---------- */
const AB = ['a', 'b'], any = '(a ∪ b)', nfa = text => toNFA(parse(text, AB), AB), THIRD = nfa(`${any}*a${any}${any}`), inside = (m, all) => none(product(m, all, 'minus'));
const LAST = nfa(`${any}*a`), SECOND = nfa(`${any}*a${any}`), FOURTH = nfa(`${any}*a${any.repeat(3)}`), START = nfa(`${any}${any}a${any}*`), THREE = nfa(any.repeat(3)), ANYWHERE = [`${any}*a${any}*`, `${any}*a${any}${any}*`, `${any}*a${any}${any}${any}*`].map(nfa);

export function stairs(expression) {
  const text = [expression ?? ''].flat().join(''); let m;
  if (!text.trim()) return { ok: false, row: 'blank', word: null };
  try { m = nfa(text); } catch { return { ok: false, row: 'unread', word: null }; }
  const d = differ(m, THIRD); if (!d) return { ok: true, row: null, word: null };
  const last = d.a && inside(m, LAST), second = d.a && inside(m, SECOND);
  const row = d.a ? ANYWHERE.some(l => !differ(m, l)) ? 'anywhere' : last !== second ? last ? 'last' : 'second' : d.word.length < 3 ? 'otherShort' : 'otherWeight'
    : inside(m, FOURTH) && !inside(m, THIRD) ? 'fourth' : d.word[2] !== 'a' && inside(m, START) ? 'fromStart' : d.word.length > 3 && inside(m, THREE) ? 'three' : 'otherMissing';
  return { ok: false, row, word: d.word };
}

export function rope(row = '', works = true) {
  const n = [...row].filter(c => c === 'b').length, k = row.length - n, order = !/ab/.test(row), ladder = row.at(-3) === 'a', balance = order && n === k;
  const line = !row ? 'nothing' : !order ? 'order' : n > k ? 'weights' : n < k ? ladder ? 'onlyLadder' : 'cabins' : !ladder ? row.length < 3 ? 'short' : 'weightAtLadder' : works ? 'both' : 'ready';
  return { balance, stairs: works && ladder, order, row: line };
}

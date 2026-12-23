/* What a door thinks. Pure functions over the data of data.js, no picture: they run in the tests (test/doors.test.js).
   A mind is an automaton as src/theory/automata.js has them: { alphabet, states, start, finals, moves: [[from, letter, to]…] }.
   What the player has built is one more of those, perhaps with bridges missing.

   machine(door)               the right one
   built(door, saved)          what the player has built so far, from what was saved: { n, text }, or the text. Without it: only what is screwed on, and
                               the keys that hang there from the start. Nothing in a damaged save can loosen a screw
   text(m)                     to save it: { n, text: text(m) } with n one higher every time (docs 11)
   tie(door, m, mood, letter, to)   a new mind with that bridge, or without it (to: null). The same one back if it is screwed on
   hang(door, m, mood, on)     the same for a key
   mine(door, mood, letter)    may the player touch this bridge? Without a letter: this key?
   step(m, mood, letter)       the next mood, null where there is no bridge
   run(m, word)                { path: [mood…], at, letter, fell, opens }   path: every mood it was in, the first one included
                               fell: it fell from `at`, hearing `letter`
   own(door, m, word)          this word went the way it goes in the right mind, disc by disc. Only then is what the door says about it true
   queue(door, n)              all words up to n letters as they knock: the short ones first, a before b
   judge(door, m)              the first word of that queue that comes out wrong, however long. null: this mind is right, for every word there is.
                               { word, kind: 'hole' | 'opened' | 'shut', path, at, letter, blame }
                               A fall always counts, even where the door would rightly have stayed shut: a mind with a hole is not a mind
     blame                     the one piece to look at: { mood, letter, to } a bridge and where it ought to go, or { mood, key: true | false }
                               a key and whether it ought to hang there
   roles(door, m)              for a mind that is right: { disc: mood whose work it does }. null for any other
   sign(door, m)               which kind of mistake: { skill, sign } for game.lost([skill], { spot, sign }), or null
   note(door, mood, letter, times)   what a knock sounds like: { note, up } or null for stone. times: how often this very bridge was walked
                               just before, when it leads back to where it starts. up: octaves above the usual one */
const ROLES = 6;   /* with more moods than this we do not try every way of sharing out the work: 7! is too many for one press */

export const machine = door => ({ alphabet: door.alphabet, states: door.moods.map(m => m.id), start: door.start, finals: [...door.keys], moves: door.bridges.map(b => b.slice(0, 3)) });

export const mine = (door, mood, letter) => letter === undefined
  ? door.freeKeys === true || !!door.freeKeys && door.freeKeys.includes(mood)
  : door.free === 'all' || door.free.some(([p, u]) => p === mood && u === letter);

const move = (m, mood, letter) => m.moves.find(([p, u]) => p === mood && u === letter);
export const step = (m, mood, letter) => move(m, mood, letter)?.[2] ?? null;

export function built(door, saved) {
  let old = null;
  if (saved) try { old = JSON.parse(saved.text ?? saved); } catch { /* as if it were the first time */ }
  const right = machine(door), has = q => right.states.includes(q), listed = Array.isArray(old?.moves) && Array.isArray(old?.finals);
  const moves = [];
  for (const [p, u, q] of right.moves) {
    if (!mine(door, p, u)) { moves.push([p, u, q]); continue; }
    const to = listed ? old.moves.find(b => b?.[0] === p && b[1] === u)?.[2] : undefined;
    if (has(to)) moves.push([p, u, to]);
  }
  const finals = right.states.filter(q => mine(door, q) && (listed || door.freeKeys === true) ? !!listed && old.finals.includes(q) : right.finals.includes(q));
  return { ...right, finals, moves };
}
export const text = m => JSON.stringify(m);

/* The bridges stay in the order of the data, so that the same mind is always the same text. */
const order = (door, moves) => door.bridges.map(([p, u]) => moves.find(b => b[0] === p && b[1] === u)).filter(Boolean);
export function tie(door, m, mood, letter, to) {
  if (!mine(door, mood, letter)) return m;
  const rest = m.moves.filter(([p, u]) => p !== mood || u !== letter);
  return { ...m, moves: order(door, to === null || to === undefined ? rest : [...rest, [mood, letter, to]]) };
}
export function hang(door, m, mood, on = true) {
  if (!mine(door, mood)) return m;
  return { ...m, finals: m.states.filter(q => q === mood ? on : m.finals.includes(q)) };
}

export function run(m, word) {
  const path = [m.start];
  for (const letter of word) {
    const at = path[path.length - 1], to = step(m, at, letter);
    if (to === null) return { path, at, letter, fell: true, opens: false };
    path.push(to);
  }
  const at = path[path.length - 1];
  return { path, at, letter: null, fell: false, opens: m.finals.includes(at) };
}

export function own(door, m, word) {
  const a = run(m, word), b = run(machine(door), word);
  return a.opens === b.opens && a.path.join() === b.path.join();
}

export function queue(door, n) {
  const all = [''];
  for (let i = 0; i < all.length; i++) if (all[i].length < n) for (const c of door.alphabet) all.push(all[i] + c);
  return all;
}

export function judge(door, m) {
  /* Both minds hear the same words. Two words that leave both in the same pair of moods have the same future, so the first is enough. */
  const right = machine(door), seen = new Set([`${right.start} ${m.start}`]), line = [[right.start, m.start, '']];
  for (const [p, q, word] of line) {
    if (q === null) return verdict(door, m, word, 'hole');
    if (right.finals.includes(p) !== m.finals.includes(q)) return verdict(door, m, word, m.finals.includes(q) ? 'opened' : 'shut');
    /* A fall is one letter longer than this word, and shorter words that are wrong come first: it waits for its turn as well. */
    for (const c of door.alphabet) {
      const a = step(right, p, c), b = step(m, q, c), key = `${a} ${b ?? `${q} ${c}`}`;
      if (!seen.has(key)) { seen.add(key); line.push([a, b, word + c]); }
    }
  }
  return null;
}
function verdict(door, m, word, kind) {
  const { path, at, letter } = run(m, word);
  return { word, kind, path, at, letter, blame: blame(door, m, word) };
}

/* Every way of sharing out the work of the door among the discs that leaves the start where it is. The door's own comes first. */
function shares(door) {
  const states = door.moods.map(m => m.id), rest = states.filter(q => q !== door.start), out = [];
  if (states.length > ROLES) return [Object.fromEntries(states.map(q => [q, q]))];
  (function next(left, map) {
    if (!left.length) { out.push(map); return; }
    const q = rest[rest.length - left.length];
    for (const to of left) next(left.filter(x => x !== to), { ...map, [q]: to });
  })(rest, { [door.start]: door.start });
  return out;
}
const under = (right, map) => ({ ...right, finals: right.finals.map(q => map[q]), moves: right.moves.map(([p, u, q]) => [map[p], u, map[q]]) });

function blame(door, m, word) {
  const plain = machine(door);
  let best = null, most = -1;
  for (const map of shares(door)) {
    const right = under(plain, map);
    const same = right.moves.filter(([p, u, q]) => step(m, p, u) === q).length + right.states.filter(q => right.finals.includes(q) === m.finals.includes(q)).length;
    if (same > most) { most = same; best = right; }
  }
  let q = m.start;
  for (const letter of word) {
    const to = step(m, q, letter), ought = step(best, q, letter);
    if (to !== ought) return { mood: q, letter, to: ought };
    q = to;
  }
  return { mood: q, key: best.finals.includes(q) };
}

export function roles(door, m) {
  if (judge(door, m)) return null;
  const right = machine(door), out = { [m.start]: right.start }, line = [m.start];
  for (const q of line) for (const c of door.alphabet) { const to = step(m, q, c); if (!(to in out)) { out[to] = step(right, out[q], c); line.push(to); } }
  return out;
}

/* The beginnings of the signs, as the traps of the skill map have them. */
const SIGNS = {
  empty: ['dfa-run', 'Λέει ότι η ε δεν γίνεται ποτέ δεκτή'],
  final: ['dfa-state-meaning', 'Για L(M) δίνει την ταμπέλα'],
  missing: ['dfa-design', 'Αφήνει κατάσταση χωρίς βέλος'],
  escape: ['dfa-design', 'Βάζει βέλος που βγάζει από την παγίδα'],
  moved: ['dfa-run', 'Αλλάζει κατάσταση σε κάθε γράμμα'],
  meaning: ['dfa-state-meaning', 'Γράφει ταμπέλα που ταιριάζει στην πρώτη λέξη']
};
export function sign(door, m) {
  const j = judge(door, m);
  if (!j) return null;
  const { mood, letter, to, key } = j.blame, out = k => ({ skill: SIGNS[k][0], sign: SIGNS[k][1] });
  if (key !== undefined) return out(j.word === '' ? 'empty' : 'final');
  if (step(m, mood, letter) === null) return out('missing');
  if (to !== mood) return out('meaning');
  /* It ought to have stayed. A mood that every letter leaves as it is, and that never opens, is the stone. */
  const best = door.moods.find(q => !door.keys.includes(q.id) && door.alphabet.every(c => door.bridges.some(b => b[0] === q.id && b[1] === c && b[2] === q.id)));
  return out(best?.id === mood ? 'escape' : 'moved');
}

const SERIES = { true: ['D', 'F', 'A'], false: ['E', 'C#', 'G'] };
export function note(door, mood, letter, times = 0) {
  const b = door.bridges.find(([p, u]) => p === mood && u === letter);
  if (!b?.[3]) return null;
  if (b[2] !== mood || !times) return { note: b[3], up: 0 };
  /* Up the chord where it opens. Down the other one where it does not, but never lower than an octave: it only starts again. */
  const row = SERIES[door.keys.includes(mood)], i = row.indexOf(b[3]) + times, round = Math.floor(i / 3);
  return { note: row[i % 3], up: door.keys.includes(mood) ? Math.min(1, round) : 0 };
}

/* Holds the bank of question 1α (1a.mjs) against the theory. Run it from anywhere:

     timeout 120 /home/alexturing/.claude/jobs/bdb68482/tmp/w/book/tools/cap.sh 2G node 1a.check.mjs         (--list also prints what was tried)

   BOOK=… says where the checkout with src/theory is, when it is not the one below. Exit code 1 when anything fails.

   What it checks
     form       ids, levels, three hints, points that add up to 15, skills that exist, no mixed alphabets, no word that belittles the reader
     words      each yes word is in the language, each no word is not
     regular    expression = language and machine = language on every word up to LONG letters, expression = machine exactly (differ of
                automata.js, no limit on length), the machine is deterministic and has the fewest states, and what each state is said to mean
                is true exactly when the machine stands there (HOLDS below, written from the text and not from the machine)
     not        the word of the proof is in the language and long enough, and every legal cut of it leaves the language with the i of
                the proof, for n = 1 … 9. The words written in the solution are the ones that are pumped. A language that the solution
                gets by an intersection or a complement is that one, word by word. And a second proof by another road (PARTED below):
                endless beginnings of words, and for any two of them an ending that is right after the one and wrong after the other, so
                no two may end in the same state. Tried for every pair of the first 25
     mistakes   each wrong answer fails, and `word` is the first one on which it does (shortlex)
     claims     sentences like «η aab ανήκει» in any text are true
   What it cannot check: that an argument in words is an argument. See the notes in 1a-notes. */
const BOOK = process.env.BOOK ?? '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book';
const from = file => import(`${BOOK}/src/${file}`);
const { accepts, differ, isDeterministic, minimize, problems, run } = await from('theory/automata.js');
const { parse, toNFA } = await from('theory/regex.js');
const { pump, splits } = await from('theory/pumping.js');
const { nth, upTo } = await from('theory/words.js');
const { skill } = await from('courses/k25/skills/index.js');
const { PROBLEMS } = await import(process.env.BANK ?? './1a.mjs');

const LONG = { 1: 240, 2: 12, 3: 8 }, LOOK = 60000, ROUNDS = 40;
let tried = 0;
const failed = [], told = process.argv.includes('--list');
const ok = (id, what, yes, more = '') => { tried++; if (!yes) failed.push(`${id}  ${what}${more ? `: ${more}` : ''}`); return yes; };
const ε = w => w === '' ? 'ε' : w;

/* ---------- Two languages ---------- */

const words = new Map();
const all = alphabet => {
  const key = alphabet.join('');
  if (!words.has(key)) words.set(key, upTo(alphabet, LONG[alphabet.length], 1e6));
  return words.get(key);
};
/** The first word, shorter ones first, on which two conditions do not agree. undefined: none among the first LOOK. */
const first = (alphabet, f, g) => {
  for (let i = 0; i < LOOK; i++) { const w = nth(alphabet, i); if (w === null || w.length > (alphabet.length === 1 ? 240 : 16)) return undefined; if (!!f(w) !== !!g(w)) return w; }
  return undefined;
};
/** A machine as a quick condition. */
const quick = m => {
  const d = minimize(m), to = new Map(d.moves.map(([p, s, q]) => [p + ' ' + s, q])), end = new Set(d.finals);
  return w => { let q = d.start; for (const s of w) q = to.get(q + ' ' + s); return end.has(q); };
};
const ofRegex = (text, alphabet) => quick(toNFA(parse(text, alphabet), alphabet));

/* ---------- a^{n+2−r}b^n as a word ---------- */

/** The word that a text with exponents means, for these numbers. null when the text is not of this kind. */
function word(text, numbers) {
  const s = text.replace(/\s/g, ''), value = e => {
    const sum = e.replace(/−/g, '-').replace(/·/g, '*').replace(/(\d|\)|[a-zA-Z])(?=[a-zA-Z(])/g, '$1*');
    if (!/^[-+*()\da-zA-Z]+$/.test(sum)) return NaN;
    return Function(...Object.keys(numbers), `return ${sum}`)(...Object.values(numbers));
  };
  let out = '';
  for (let i = 0; i < s.length;) {
    let piece;
    if (s[i] === '(') { const j = s.indexOf(')', i); if (j < 0) return null; piece = s.slice(i + 1, j); i = j + 1; } else piece = s[i++];
    if (!/^[a-c]+$/.test(piece)) return null;
    let n = 1;
    if (s[i] === '^') {
      if (s[i + 1] === '{') { const j = s.indexOf('}', i); n = value(s.slice(i + 2, j)); i = j + 1; } else { n = value(s[i + 1]); i += 2; }
    }
    if (!Number.isInteger(n) || n < 0) return null;
    out += piece.repeat(n);
  }
  return out;
}

/* ---------- What the states of each machine are said to mean, from the text of `means` ---------- */

const many = (w, s) => { let n = 0; for (let i = w.indexOf(s); i >= 0; i = w.indexOf(s, i + 1)) n++; return n; };
const A = w => many(w, 'a'), B = w => many(w, 'b'), ends = s => w => w.endsWith(s), mod = (x, m) => ((x % m) + m) % m;
const aboard = w => { let d = 0; for (const s of w) { d += s === 'a' ? 1 : -1; if (d < 0 || d > 2) return NaN; } return d; };
const groups = w => w.split('b').filter(Boolean).length;
const evenAreA = w => [...w].every((s, i) => i % 2 === 0 || s === 'a');
const four = ['', 'ab', 'aabb', 'aaabbb'];
const quiet = w => !w.includes('aa') && !w.includes('bb');
/** In a^kb^m with m ≥ 1: how many b are still missing until k · m ≥ 3. NaN for any other word. */
const missing = w => { const m = /^(a+)(b+)$/.exec(w); if (!m) return NaN; let left = 0; while (m[1].length * (m[2].length + left) < 3) left++; return left; };
export const HOLDS = {
  '1a-01': { q0: w => /^(aa)*$/.test(w), q1: w => /^a(aa)*$/.test(w), q2: w => /^a(aa)*b(bbb)*$/.test(w), q3: w => /^a(aa)*bb(bbb)*$/.test(w), q4: w => /^a(aa)*bbb(bbb)*$/.test(w), q5: w => /^(aa)*b/.test(w) || /ba/.test(w) },
  '1a-02': { q0: w => w === '', q1: w => w === 'a', q2: w => w === 'aa', q3: w => w === 'aaa', q4: w => /^a+b+$/.test(w) && A(w) <= 3 && A(w) - B(w) === 2, q5: w => /^a+b+$/.test(w) && A(w) <= 3 && A(w) - B(w) === 1, q6: w => /^a+b+$/.test(w) && A(w) <= 3 && A(w) === B(w), q7: w => !four.some(v => v.startsWith(w)) },
  '1a-03': { q0: w => w === '', q1: w => w === 'a', q2: w => /^ab/.test(w) && /b$/.test(w), q3: w => /^ab/.test(w) && /ba$/.test(w), q4: w => /^ab/.test(w) && /aa$/.test(w), q5: w => w !== '' && w !== 'a' && !/^ab/.test(w) },
  '1a-04': { q0: w => !A(w) && !B(w), q1: w => A(w) >= 1 && !B(w), q2: w => !A(w) && B(w) === 1, q3: w => A(w) >= 1 && B(w) === 1, q4: w => B(w) >= 2 },
  '1a-05': { q0: w => evenAreA(w) && w.length % 2 === 0, q1: w => evenAreA(w) && w.length % 2 === 1, q2: w => !evenAreA(w) },
  '1a-06': { q0: w => !/a$/.test(w) && !/ab$/.test(w), q1: ends('a'), q2: ends('ab') },
  '1a-07': { q0: w => /^b*$/.test(w), q1: w => /^b*a/.test(w), q2: w => /^b*c/.test(w) },
  '1a-08': { q0: w => w.length % 3 === 0, q1: w => w.length % 3 === 1, q2: w => w.length % 3 === 2 },
  '1a-09': { q0: w => !B(w), q1: w => !/bb|baa/.test(w) && /b$/.test(w), q2: w => !/bb|baa/.test(w) && /ba$/.test(w), q3: w => /bb|baa/.test(w) },
  '1a-11': { q0: w => !/[ab]/.test(w), q1: w => /a/.test(w) && !/b/.test(w), q2: w => /b/.test(w) },
  '1a-12': { q0: w => !/aba/.test(w) && !/a$/.test(w) && !/ab$/.test(w), q1: w => !/aba/.test(w) && /a$/.test(w), q2: w => !/aba/.test(w) && /ab$/.test(w), q3: w => /aba/.test(w) },
  '1a-13': { q0: w => w === '', q1: w => !/aa|bbb/.test(w) && /a$/.test(w), q2: w => !/aa|bbb/.test(w) && /(^|a)b$/.test(w), q3: w => !/aa|bbb/.test(w) && /(^|a)bb$/.test(w), q4: w => /aa|bbb/.test(w) },
  '1a-14': { q0: w => many(w, 'aa') === 0 && !/a$/.test(w), q1: w => many(w, 'aa') === 0 && /a$/.test(w), q2: w => many(w, 'aa') === 1 && /a$/.test(w), q3: w => many(w, 'aa') === 1 && /b$/.test(w), q4: w => many(w, 'aa') >= 2 },
  '1a-15': { q0: w => aboard(w) === 0, q1: w => aboard(w) === 1, q2: w => aboard(w) === 2, q3: w => Number.isNaN(aboard(w)) },
  '1a-17': { q0: w => w === '', q1: w => /^a/.test(w) && /a$/.test(w), q2: w => /^a/.test(w) && /ab$/.test(w), q3: w => /^a/.test(w) && /bb$/.test(w), q4: w => /^b/.test(w) },
  '1a-22': { q0: w => w === '', q1: w => !/^a|aa/.test(w) && /b$/.test(w), q2: w => !/^a|aa/.test(w) && /a$/.test(w), q3: w => /^a|aa/.test(w) },
  '1a-23': { q0: w => groups(w) === 0, q1: w => groups(w) === 1 && /a$/.test(w), q2: w => groups(w) === 1 && /b$/.test(w), q3: w => groups(w) >= 2 },
  '1a-24': { q0: w => w === '', q1: w => /^a/.test(w) && /a$/.test(w), q2: w => /^a/.test(w) && /b$/.test(w), q3: w => /^b/.test(w) },
  '1a-26': { q0: w => w === '', q1: w => quiet(w) && /a$/.test(w), q2: w => quiet(w) && /b$/.test(w), q3: w => /aa/.test(w) && !/bb/.test(w) && /a$/.test(w), q4: w => /aa/.test(w) && !/bb/.test(w) && /b$/.test(w), q5: w => /bb/.test(w) && !/aa/.test(w) && /b$/.test(w), q6: w => /bb/.test(w) && !/aa/.test(w) && /a$/.test(w), q7: w => /aa/.test(w) && /bb/.test(w) },
  '1a-28': { q0: w => A(w) % 2 === 0 && B(w) % 2 === 0, q1: w => A(w) % 2 === 1 && B(w) % 2 === 0, q2: w => A(w) % 2 === 0 && B(w) % 2 === 1, q3: w => A(w) % 2 === 1 && B(w) % 2 === 1 },
  '1a-29': { q0: w => w === '', q1: w => w === 'a', q2: w => w === 'aa', q3: w => /^aaaa*$/.test(w), q4: w => missing(w) === 2, q5: w => missing(w) === 1, q6: w => missing(w) === 0, q7: w => /^b|ba/.test(w) },
  '1a-31': { q0: w => mod(A(w) - B(w), 3) === 0, q1: w => mod(A(w) - B(w), 3) === 1, q2: w => mod(A(w) - B(w), 3) === 2 },
  '1a-33': { q0: w => w === '', q1: w => w.length === 1, q2: w => w.length >= 2 },
  '1a-35': { q0: w => w === '', q1: w => quiet(w) && /a$/.test(w), q2: w => quiet(w) && /b$/.test(w), q3: w => !quiet(w) },
  '1a-38': { q0: w => w === '' || parseInt(w, 2) % 3 === 0, q1: w => w !== '' && parseInt(w, 2) % 3 === 1, q2: w => w !== '' && parseInt(w, 2) % 3 === 2 }
};

/* ---------- One problem ---------- */

const NAMES = new Set(PROBLEMS.map(p => p.id));
const BELITTLES = /προφαν|απλώς|εύκολ|τετριμμ|βεβαίως|φυσικά|ουσιαστικ|απλά /i;
const strings = p => [p.title, p.idea, p.text, ...p.hints, p.think, p.solution, ...p.points.map(x => x[0]), ...p.mistakes.flatMap(m => [m.answer, m.why]), ...Object.values(p.answers.means ?? {})];

function form(p, at) {
  const { id } = p, said = (what, yes, more) => ok(id, what, yes, more);
  said('id in order', id === `1a-${String(at + 1).padStart(2, '0')}`);
  said('level', [1, 2, 3, 4].includes(p.level) && (at === 0 || PROBLEMS[at - 1].level <= p.level));
  for (const key of ['title', 'idea', 'text', 'think', 'solution']) said(key, typeof p[key] === 'string' && p[key].trim() === p[key] && p[key].length > 8);
  said('like', typeof p.like === 'string' && (p.like === 'none' || p.like.length > 4));
  said('three hints', p.hints.length === 3 && p.hints.every(h => h.length > 12));
  said('points add up to 15', p.points.reduce((n, [, x]) => n + x, 0) === 15 && p.points.every(([t, x]) => t && Number.isInteger(x) && x > 0));
  said('mistakes', p.mistakes.length >= 2 && p.mistakes.every(m => m.answer && m.why && (m.word === null || typeof m.word === 'string')));
  for (const s of p.skills) said('skill exists', !!skill(s), s);
  said('the title does not say the answer', !/κανονικ/.test(p.title));
  said('asks', /Είναι η L κανονική;/.test(p.text));
  for (const s of strings(p)) {
    const mixed = /[A-Za-z][α-ωά-ώΑ-Ω]|[α-ωά-ώΑ-ΩΆ-Ώ][A-Za-z]/.exec(s);
    said('no mixed alphabets', !mixed, mixed && s.slice(Math.max(0, mixed.index - 20), mixed.index + 20));
    said('no belittling word', !BELITTLES.test(s), BELITTLES.exec(s)?.[0]);
    said('brackets close', (s.match(/\{/g) ?? []).length === (s.match(/\}/g) ?? []).length && (s.match(/\(/g) ?? []).length === (s.match(/\)/g) ?? []).length, s.slice(0, 60));
    said('quotes close', (s.match(/«/g) ?? []).length === (s.match(/»/g) ?? []).length, s.slice(0, 60));
    said('no two spaces, no space before a stop', !/ {2}| [.,;:]/.test(s), s.slice(0, 60));
  }
}

/** Sentences like «η aab ανήκει» and «η abba δεν ανήκει», said of L. */
function claims(p) {
  const { has, alphabet } = p.language, letters = alphabet.join('');
  for (const s of strings(p)) for (const part of s.split(/(?<=[.:;])\s/)) {
    if (/ στην K| στην A[^-ω]/.test(part)) continue; /* said of another language */
    for (const [, w, not] of part.matchAll(new RegExp(`(?:^|[\\s«(])(?:[Ηη]|[Ττ]η|[Ττ]ην|σκέτη) ([${letters}]+) (δεν )?ανήκ`, 'g'))) ok(p.id, 'what the text says of a word', has(w) === !not, `${w} ${not ?? ''}ανήκει`);
  }
}

function regular(p) {
  const { id, language: { alphabet, has }, answers: { regex, machine, means } } = p;
  const nfa = toNFA(parse(regex, alphabet), alphabet), byRegex = quick(nfa), byMachine = quick(machine);
  let off = all(alphabet).find(w => byRegex(w) !== has(w));
  ok(id, 'expression = language', off === undefined, ε(off));
  off = all(alphabet).find(w => byMachine(w) !== has(w));
  ok(id, 'machine = language', off === undefined, ε(off));
  /* quick() makes the machine smaller first, so ask the machine as it is written too */
  off = all(alphabet).slice(0, 2000).find(w => accepts(machine, w) !== has(w));
  ok(id, 'machine as written = language', off === undefined, ε(off));
  const d = differ(nfa, machine);
  ok(id, 'expression = machine, exactly', d === null, d && ε(d.word));
  ok(id, 'the solution has the expression', p.solution.includes(regex));
  for (const q of machine.states) ok(id, 'the solution has every state', p.solution.includes(q.replace('q', 'q_')), q);
  ok(id, 'nothing is left to fill in', !p.solution.includes('αυτόματο}'));
  if (!means) { ok(id, 'only 1a-19 is not deterministic', id === '1a-19' && problems(machine).every(x => ['double', 'missing'].includes(x.kind))); return; }
  ok(id, 'deterministic', isDeterministic(machine));
  ok(id, 'fewest states', minimize(machine).states.length === machine.states.length);
  const holds = HOLDS[id];
  ok(id, 'every state means something', machine.states.every(q => means[q] && holds?.[q]) && Object.keys(means).length === machine.states.length);
  const to = new Map(machine.moves.map(([x, s, y]) => [x + s, y]));
  off = all(alphabet).slice(0, 2100).find(w => { let q = machine.start; for (const s of w) q = to.get(q + s); return machine.states.some(x => !!holds[x](w) !== (x === q)); });
  ok(id, 'the states mean what is said of them', off === undefined, ε(off));
}

/* The second proof of each «not regular»: [the beginning number k, the ending that parts number k from any later number l]. */
const a = n => 'a'.repeat(n), b = n => 'b'.repeat(n), c = n => 'c'.repeat(n);
export const PARTED = {
  '1a-10': [k => a(k + 2), k => b(k)],
  '1a-16': [k => a(k), (k, l) => b(l)],
  '1a-18': [k => a(k), k => b(k)],
  '1a-20': [k => a(k), k => 'b' + a(k)],
  '1a-21': [k => a(2 * k), k => b(k)],
  '1a-25': [k => a(k + 1), k => b(k + 1)],
  '1a-27': [k => a(k + 1), k => 'b' + a(k + 1)],
  '1a-30': [k => a(k + 1), k => b(k + 1)],
  '1a-32': [k => a(k), k => b(2 * k)],
  '1a-34': [k => a(k * (k + 1)), k => a(2 * (k + 1))],
  '1a-36': [k => a(k + 1) + 'b', k => a(k + 1) + 'b'],
  '1a-37': [k => a(k), k => b(k)],
  '1a-39': [k => a(k) + 'b', k => c(k)],
  '1a-40': [k => 'a' + b(k), k => c(k)]
};

function notRegular(p) {
  const { id, language: { alphabet, has }, answers: { pump: plan, cut } } = p, target = plan.on === 'cut' ? cut.has : has;
  if (cut) {
    const keeps = ofRegex(cut.with, alphabet), off = all(alphabet).find(w => cut.has(w) !== ((cut.complement ? !has(w) : has(w)) && keeps(w)));
    ok(id, 'the language that is left after the cut', off === undefined, ε(off));
    ok(id, 'the solution has it', p.solution.includes(cut.say) && p.solution.includes(cut.with));
  }
  const saidWord = /w = ([a-c(][^ ,.:]*)/.exec(p.solution.slice(p.solution.search(/Παίρνω/)))?.[1];
  ok(id, 'the solution plays the word of the plan', saidWord === plan.say, `${saidWord} ≠ ${plan.say}`);
  const saidI = Number(/Για i = (\d)/.exec(p.solution)?.[1]);
  ok(id, 'the solution takes the i of the plan', saidI === plan.i);
  const result = [...p.solution.matchAll(/(?:xz|xyyz) = ([a-c][^ ,.]*)/g)].at(-1)?.[1] ?? /ανήκει στην K η ([a-c]\^[^ ,.]*)/.exec(p.solution)?.[1];
  ok(id, 'the solution says what comes out', !!result || id === '1a-34');
  for (let n = 1; n <= 9; n++) {
    const w = plan.word(n);
    ok(id, 'the word is what the text says', word(plan.say, { n, N: n }) === w, `n = ${n}`);
    ok(id, 'the word may be played', target(w) && w.length >= n, `n = ${n}`);
    for (const s of splits(w, n)) {
      const out = pump(s, plan.i);
      ok(id, 'pumped word leaves the language', !target(out), `n = ${n}, ${ε(s.x)}|${s.y}|${ε(s.z)}`);
      const r = s.y.length;
      if (result && !(id === '1a-40' && s.y.includes('a'))) ok(id, 'pumped word is what the text says', word(result, { n, N: n, r }) === out, `n = ${n}, r = ${r}: ${result}`);
      if (id === '1a-34') { const len = out.length, now = n * (n + 1); ok(id, 'it falls in the gap', len === now + r && now < len && len < (n + 1) * (n + 2) && (n + 1) * (n + 2) === now + 2 * (n + 1)); }
    }
  }
  const [start, end] = PARTED[id] ?? [];
  ok(id, 'there is a second proof', !!start);
  for (let l = 1; l < 25; l++) for (let k = 0; k < l; k++) ok(id, 'second proof: the ending parts the two', has(start(k) + end(k, l)) !== has(start(l) + end(k, l)), `${k} and ${l}`);
}

function mistakes(p) {
  const { id, language: { alphabet, has }, answers: { verdict } } = p;
  for (const m of p.mistakes) {
    const t = m.test ?? { regex: m.answer }, more = `«${m.answer}»`;
    const played = n => { const s = /w = ([a-c(][^ ,]*[^ ,.])/.exec(m.answer)?.[1]; return s ? word(s, { n, N: n }) : undefined; };
    if (t.regex || t.machine || t.has) {
      const f = t.has ?? (t.machine ? quick(t.machine) : ofRegex(t.regex, alphabet)), w = first(alphabet, f, has);
      ok(id, 'wrong answer fails first on its word', w !== undefined && w === m.word, `${more} fails first on ${w === undefined ? 'nothing' : ε(w)}, not on ${m.word === null ? 'null' : ε(m.word)}`);
    } else if (t.bad) {
      const [n, x, y] = t.bad, z = m.word.slice(x.length + y.length);
      ok(id, 'bad choice: it is the word of the answer', played(n) === m.word, `${more} ${played(n)}`);
      ok(id, 'bad choice: the cut is legal', m.word.startsWith(x + y) && y !== '' && (x + y).length <= n && m.word.length >= n, more);
      let stays = true;
      for (let i = 0; i <= ROUNDS; i++) stays &&= has(x + y.repeat(i) + z);
      ok(id, 'bad choice: no i helps', stays, more);
    } else if (t.out) {
      ok(id, 'the word is not even in the language', !has(m.word) && played(t.out) === m.word, more);
    } else if (t.stays) {
      const [n, x, y, z, i] = t.stays;
      ok(id, 'wrong i: the cut is legal', has(x + y + z) && played(n) === x + y + z && y !== '' && (x + y).length <= n, more);
      ok(id, 'wrong i: the word stays', x + y.repeat(i) + z === m.word && has(m.word) && new RegExp(`i = ${i}`).test(m.answer), more);
    } else if (t.inside || t.outside) {
      ok(id, 'the word that shows it', has(m.word) === !!t.inside, more);
    } else {
      ok(id, 'a mistake without a word', m.word === null && (t.argument || t.verdict === !verdict), more);
    }
  }
}

for (const [at, p] of PROBLEMS.entries()) {
  const before = tried, was = failed.length;
  form(p, at);
  const { language: { has, words: { yes, no } }, answers } = p;
  for (const w of yes) ok(p.id, 'yes word', has(w), ε(w));
  for (const w of no) ok(p.id, 'no word', !has(w), ε(w));
  if (answers.verdict) regular(p); else notRegular(p);
  mistakes(p);
  claims(p);
  if (told) console.log(`${p.id}  ${answers.verdict ? 'regular    ' : 'not regular'}  level ${p.level}  ${String(tried - before).padStart(4)} checks${failed.length > was ? `, ${failed.length - was} failed` : ''}  ${p.title}`);
}
const good = PROBLEMS.filter(p => p.answers.verdict).length;
ok('all', '40 problems, 26 regular and 14 not', PROBLEMS.length === 40 && good === 26);
ok('all', 'no id twice', NAMES.size === PROBLEMS.length);
ok('all', 'no title and no statement twice', new Set(PROBLEMS.map(p => p.title)).size === 40 && new Set(PROBLEMS.map(p => p.text)).size === 40);
/* No two problems ask about the same language, not even after a and b change places. */
const print = p => { const swap = { a: 'b', b: 'a', c: 'c' }, bits = f => upTo(['a', 'b', 'c'], 6).map(w => f(w) ? 1 : 0).join(''), inside = w => [...w].every(s => p.language.alphabet.includes(s)); return [bits(w => inside(w) && p.language.has(w)), bits(w => { const v = [...w].map(s => swap[s]).join(''); return inside(v) && p.language.has(v); })]; };
const seen = new Map();
for (const p of PROBLEMS) { const [x, y] = print(p); ok(p.id, 'a language of its own', !seen.has(x), seen.get(x)); seen.set(x, p.id); seen.set(y, p.id); }

for (const f of failed) console.log('FAILED ', f);
console.log(`${PROBLEMS.length} problems (${good} regular, ${PROBLEMS.length - good} not), ${tried} checks, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;

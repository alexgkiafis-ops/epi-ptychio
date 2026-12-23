/* The doors of the course (src/courses/k25/doors): every machine against its rule, which is written another way, and what mind.js makes
   of the minds that a player can build. The newcomer has 5832 complete ones, so all of them are tried. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOORS, ORDER } from '../src/courses/k25/doors/data.js';
import { built, hang, judge, machine, mine, note, own, queue, roles, run, sign, step, text, tie } from '../src/courses/k25/doors/mind.js';
import { accepts, differ, minimize, problems } from '../src/theory/automata.js';
import { skill } from '../src/courses/k25/skills/index.js';
import { reply } from '../src/courses/k25/doors/lines.js';
import { TEXT } from '../src/courses/k25/lodge/lines.js';

const all = ORDER.map(id => DOORS[id]), { thodoros, voula, neos } = DOORS, S = ['quiet', 'ready', 'hurt'], AB = ['a', 'b'];
/** The right mind with some pieces changed: { 'ready a': 'hurt' }, and perhaps other keys. */
const but = (door, changes = {}, keys) => {
  let m = machine(door);
  for (const [k, to] of Object.entries(changes)) { const [q, c] = k.split(' '); m = { ...m, moves: [...m.moves.filter(b => b[0] !== q || b[1] !== c), ...to ? [[q, c, to]] : []] }; }
  return keys ? { ...m, finals: keys } : m;
};
/** All six bridges and any keys: every complete mind of the newcomer. */
function* minds() {
  for (let c = 0; c < 729; c++) {
    const moves = []; let x = c;
    for (const q of S) for (const l of AB) { moves.push([q, l, S[x % 3]]); x = Math.floor(x / 3); }
    for (let f = 0; f < 8; f++) yield { alphabet: AB, states: S, start: 'quiet', finals: S.filter((_, i) => f >> i & 1), moves };
  }
}

test('every machine says what its rule says, for all words up to ten letters', () => {
  for (const door of all) {
    const m = machine(door), words = queue(door, 10);
    assert.equal(words.length, 2047);
    for (const w of words) { assert.equal(accepts(m, w), door.rule.test(w), `${door.id} on ${w || 'ε'}`); assert.equal(run(m, w).opens, door.rule.test(w)); }
    assert.deepEqual(problems(m), []);
    assert.equal(minimize(m).states.length, door.moods.length, `${door.id} has a mood too many`);
  }
});

test('they open where the design says', () => {
  const lists = { thodoros: ['a aa ba aba bba', ' b ab bb bab'], voula: [' a b ab bab', 'bb abb bba bbb abba'], neos: [' b ba bb bab', 'a aa ab aba baa'] };
  for (const [id, [yes, no]] of Object.entries(lists)) {
    for (const w of yes.split(' ')) assert.ok(run(machine(DOORS[id]), w).opens, `${id} opens to ${w || 'ε'}`);
    for (const w of no.split(' ')) assert.ok(!run(machine(DOORS[id]), w).opens, `${id} stays shut to ${w || 'ε'}`);
  }
  assert.deepEqual(neos.latch.map(neos.rule.test), [true, false, true]);
  assert.deepEqual(neos.latch.map(neos.rule.marks), [[null, true], [null, true, false], [null]]);
});

test('the data is whole', () => {
  for (const door of all) {
    assert.match(door.rule.formal, /^\{w ∈ \{a,b\}\* \| .+\}$/);
    for (const m of door.moods) {
      assert.ok(m.name && m.means && m.at.length === 2 && m.rim.hook, `${door.id} ${m.id}`);
      assert.ok(m.face === 'hurt' || m.face.lids !== undefined);
      /* A mood that nothing leads out of, and that never opens, is the stone, and looks the same on every door. */
      const stone = !door.keys.includes(m.id) && AB.every(c => step(machine(door), m.id, c) === m.id);
      assert.equal(m.face === 'hurt', stone, `${door.id} ${m.id}: the face of stone`);
      if (m.face !== 'hurt') assert.ok(!/περιμένω/.test(m.means), 'it says what was heard, not what it waits for');
    }
    for (const w of queue(door, 4)) assert.equal(door.rule.marks(w).length, w.length);
  }
});

test('the sound of a bridge tells where it leads', () => {
  for (const door of all) for (const [, , to, n] of door.bridges) {
    if (door.keys.includes(to)) assert.ok(['D', 'F', 'A'].includes(n), `${door.id}: ${n} into ${to}`);
    else if (DOORS[door.id].moods.find(m => m.id === to).face === 'hurt') assert.equal(n, null);
    else assert.ok(['C#', 'E', 'G'].includes(n));
  }
  const song = (door, w) => { let q = door.start, before = '', times = 0; return [...w].map(c => { const k = q + c; times = k === before ? times + 1 : 0; before = k; const n = note(door, q, c, times); q = step(machine(door), q, c); return n ? n.note + (n.up || '') : '-'; }).join(' '); };
  assert.equal(song(thodoros, 'abba'), 'D C# E D');
  assert.equal(song(voula, 'bab'), 'F A F');
  assert.equal(song(neos, 'bab'), 'A D A');
  assert.equal(song(thodoros, 'aaaa'), 'D F A D1');
  assert.equal(song(thodoros, 'bbb'), 'E C# G');
  assert.equal(song(neos, 'aba'), '- - -');
});

test('built: what is screwed on cannot come loose, whatever was saved', () => {
  assert.deepEqual([built(neos).moves, built(neos).finals], [[], []]);
  const v = built(voula);
  assert.equal(v.moves.length, 5);
  assert.deepEqual(v.finals, ['calm', 'sulky'], 'her key hangs there until somebody falls');
  assert.equal(run(v, 'ba').fell, true);
  assert.deepEqual(run(v, 'bab'), { path: ['calm', 'sulky'], at: 'sulky', letter: 'a', fell: true, opens: false });
  assert.deepEqual(built(thodoros), machine(thodoros));
  for (const bad of ['', '{', 'null', '7', '[]', '{"moves":7,"finals":[]}', '{"moves":[null,["sulky","a","nowhere"],["calm","b","hurt"]],"finals":["hurt"]}']) {
    const m = built(voula, bad);
    assert.equal(m.moves.length, 5, bad); assert.equal(step(m, 'calm', 'b'), 'sulky'); assert.ok(m.finals.includes('calm'));
    assert.equal(m.finals.includes('hurt'), bad.includes('"hurt"]}'), 'her one key may hang there, and only if somebody hung it');
  }
  let m = built(neos);
  m = hang(neos, tie(neos, tie(neos, m, 'ready', 'a', 'quiet'), 'quiet', 'b', 'ready'), 'quiet');
  assert.deepEqual(built(neos, text(m)), m);
  assert.deepEqual(built(neos, { n: 3, text: text(m) }), m);
  assert.deepEqual(m.moves.map(b => b.join('')), ['quietbready', 'readyaquiet'], 'always in the order of the data');
  assert.equal(tie(neos, m, 'ready', 'a', null).moves.length, 1);
  assert.equal(tie(voula, v, 'calm', 'a', 'hurt'), v);
  assert.equal(hang(voula, v, 'calm', false), v);
  assert.ok(mine(voula, 'sulky', 'a') && mine(voula, 'sulky') && !mine(voula, 'sulky', 'b') && !mine(voula, 'calm') && mine(voula, 'hurt') && mine(neos, 'hurt'));
});

test('the queue builds the newcomer: each customer needs the next piece', () => {
  let m = built(neos);
  const asked = [];
  for (let i = 0; i < 20; i++) {
    const j = judge(neos, m);
    if (!j) break;
    const { mood, letter, to, key } = j.blame;
    asked.push(`${j.word || 'ε'} ${j.kind} ${mood}${letter ?? ''}`);
    m = key === undefined ? tie(neos, m, mood, letter, to) : hang(neos, m, mood, key);
  }
  assert.deepEqual(asked, ['ε shut quiet', 'a hole quieta', 'b hole quietb', 'b shut ready', 'aa hole hurta', 'ab hole hurtb', 'ba hole readya', 'bb hole readyb']);
  assert.deepEqual(m, machine(neos));
});

test('Voula: the three places where her bridge can go', () => {
  const at = to => judge(voula, tie(voula, built(voula), 'sulky', 'a', to));
  const hole = judge(voula, built(voula));
  assert.deepEqual([hole.word, hole.kind, hole.at, hole.letter], ['ba', 'hole', 'sulky', 'a']);
  assert.deepEqual(hole.blame, { mood: 'sulky', letter: 'a', to: 'calm' });
  assert.equal(at('calm'), null);
  for (const to of ['sulky', 'hurt']) assert.deepEqual(at(to).blame, { mood: 'sulky', letter: 'a', to: 'calm' });
  for (const [to, end] of [['calm', 'sulky'], ['sulky', 'hurt'], ['hurt', 'hurt']]) assert.equal(run(tie(voula, built(voula), 'sulky', 'a', to), 'bab').at, end);
});

test('the usual mistakes, and the customer that shows each', () => {
  const right = machine(neos), stops = (m, word, blamed) => { const j = judge(neos, m); assert.equal(j?.word, word); if (blamed) assert.equal(`${j.blame.mood} ${j.blame.letter ?? 'key'}`, blamed); };
  assert.equal(judge(neos, right), null);
  stops(but(neos, {}, ['ready']), '', 'quiet key');
  stops(but(neos, {}, ['quiet']), 'b', 'ready key');
  stops(but(neos, {}, S), 'a', 'hurt key');
  for (const [k, to, word] of [['quiet a', 'quiet', 'a'], ['quiet a', 'ready', 'a'], ['ready a', 'ready', 'baa'], ['ready a', 'hurt', 'ba'], ['ready b', 'quiet', 'bba'], ['ready b', 'hurt', 'bb'],
    ['quiet b', 'quiet', 'ba'], ['quiet b', 'hurt', 'b'], ['hurt b', 'ready', 'ab'], ['hurt b', 'quiet', 'ab'], ['hurt a', 'quiet', 'aa'], ['hurt a', 'ready', 'aa']]) stops(but(neos, { [k]: to }), word, k);
  /* after every a a b, and after every b an a */
  stops(but(neos, { 'quiet a': 'ready', 'quiet b': 'quiet', 'ready a': 'hurt', 'ready b': 'quiet' }, ['quiet']), 'ab');
  stops(but(neos, { 'quiet a': 'quiet', 'ready b': 'hurt' }), 'a');
});

test('of the 5832 complete minds exactly two are right, and both do the same work', () => {
  const right = [], words = queue(neos, 3);
  for (const m of minds()) {
    const j = judge(neos, m), first = words.find(w => run(m, w).opens !== neos.rule.test(w));
    assert.equal(j?.word, first, 'three letters are always enough');
    if (!j) { right.push(m); assert.equal(differ(m, machine(neos)), null); continue; }
    assert.equal(roles(neos, m), null);
    assert.equal(j.kind, run(m, j.word).opens ? 'opened' : 'shut');
    /* The piece that is blamed was really on the way, and is really different from what it ought to be. */
    const { mood, letter, to, key } = j.blame;
    assert.ok(j.path.includes(mood));
    if (key === undefined) assert.notEqual(step(m, mood, letter), to); else assert.equal(m.finals.includes(mood), !key);
  }
  assert.equal(right.length, 2);
  assert.deepEqual(roles(neos, right.find(m => step(m, 'quiet', 'a') === 'hurt')), { quiet: 'quiet', hurt: 'hurt', ready: 'ready' });
  assert.deepEqual(roles(neos, right.find(m => step(m, 'quiet', 'a') === 'ready')), { quiet: 'quiet', ready: 'hurt', hurt: 'ready' });
});

test('whoever does what the blame says gets there, from any mind', () => {
  let n = 0;
  for (const start of minds()) {
    if (n++ % 7) continue;
    let m = start, steps = 0;
    for (let j; (j = judge(neos, m)); steps++) {
      assert.ok(steps < 12, 'it goes round in circles');
      const { mood, letter, to, key } = j.blame;
      m = key === undefined ? tie(neos, m, mood, letter, to) : hang(neos, m, mood, key);
    }
  }
});

test('own: a remark is only made about a word that went its right way', () => {
  assert.ok(own(neos, machine(neos), 'ba'));
  assert.ok(!own(neos, but(neos, { 'ready a': 'hurt' }), 'ba'));
  assert.ok(!own(neos, but(neos, { 'quiet a': 'ready', 'hurt a': 'ready' }, ['quiet', 'hurt']), 'a'), 'shut, but in another disc');
  assert.ok(!own(neos, built(neos), 'a'));
});

test('every mistake has a name in the skill map', () => {
  for (const door of [voula, neos]) for (const w of door.skills ? [...door.skills.won, ...door.skills.helped] : []) assert.ok(skill(w), `no skill ${w}`);
  const seen = new Set();
  const look = (door, m) => {
    const s = sign(door, m);
    if (!s) return assert.equal(judge(door, m), null);
    seen.add(s.sign);
    assert.equal([skill(s.skill), ...skill(s.skill).needs.map(skill)].flatMap(k => k.traps ?? []).filter(t => t.sign.startsWith(s.sign)).length, 1, s.sign);
  };
  look(neos, built(neos)); look(voula, built(voula)); look(neos, hang(neos, built(neos), 'quiet'));
  for (const m of minds()) look(neos, m);
  assert.equal(seen.size, 6);
  assert.match(sign(neos, but(neos, {}, ['ready'])).sign, /η ε/);
  assert.match(sign(neos, but(neos, { 'hurt b': 'quiet' })).sign, /παγίδα/);
  assert.equal(sign(neos, but(neos, { 'hurt b': null })).skill, 'dfa-design');
});

test('a door answers whatever is done to it, shortly, and never says «Λάθος»', () => {
  for (const door of all) {
    const tally = { stood: 1, shut: 0, empty: 0, row: 0, swing: 0, turns: {} };
    for (const q of door.moods) for (const letter of [null, ...AB]) for (const opens of [true, false]) for (let i = 0; i < 4; i++) {
      const e = letter ? { type: 'knock', letter, from: q.id, to: q.id, word: letter } : { type: 'ring', word: i ? 'a'.repeat(i) : '', from: q.id, opens };
      if (!letter && !opens) tally.shut++;
      const said = reply(door, e, tally);
      if (!letter) assert.ok(said, `${door.id} says nothing from ${q.id}`);
      if (said) { assert.ok(said.split(/\s+/).length <= 20, said); assert.doesNotMatch(said, /λάθος/i); }
    }
  }
});

test('nobody in the lodge talks for more than 45 words before the player does something', () => {
  const texts = o => Array.isArray(o) ? [o.join(' ')] : typeof o === 'object' ? Object.values(o).flatMap(texts) : [o];
  for (const t of texts(TEXT)) { assert.ok(t.split(/\s+/).length <= 45, t); assert.doesNotMatch(t, /λάθος|undefined/i); }
  assert.deepEqual(Object.keys(TEXT.latch), neos.latch);
});

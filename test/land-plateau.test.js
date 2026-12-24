/* What stands on the ground of the Οροπέδιο (src/courses/k25/land): a tape with a machine, two machines and a desk, the wall with the lamps. No picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { config, createTape, rows, say } from '../src/courses/k25/land/striphands.js';
import { together, should, unpack, pack, wrongWord } from '../src/courses/k25/land/turns.js';
import { createRows } from '../src/courses/k25/land/rows.js';
import { answer, run } from '../src/theory/turing.js';
import { shortlex, upTo } from '../src/theory/words.js';

/* The machines of docs/places/plateau.md, 2. */
const names = { turn: 'Γύρνα', first: 'Πρώτο', wipedA: 'Έσβησα a', go: 'Πήγαινε', last: 'Τελευταίο', wipedB: 'Έσβησα b' };
const LOG = { symbols: ['a', 'b'], states: ['turn', 'first', 'wipedA', 'go', 'last', 'wipedB', 'yes', 'no'], start: 'turn', halts: ['yes', 'no'], names, moves: [
  ['turn', 'a', 'turn', '←'], ['turn', 'b', 'turn', '←'], ['turn', '⊔', 'first', '→'], ['first', 'a', 'wipedA', '⊔'], ['first', 'b', 'no', 'b'], ['first', '⊔', 'yes', '⊔'], ['wipedA', '⊔', 'go', '→'],
  ['go', 'a', 'go', '→'], ['go', 'b', 'go', '→'], ['last', 'a', 'no', 'a'], ['last', 'b', 'wipedB', '⊔'], ['last', '⊔', 'no', '⊔'], ['wipedB', '⊔', 'turn', '←']] };
const PLATES = { lines: [['go', '⊔']], plates: [['last', '→'], ['last', '←'], ['last', '⊔']], lies: null };
const LIGHTS = { symbols: ['a', 'b'], states: ['s', 'seek', 'yes', 'no'], start: 's', halts: ['yes', 'no'], names: { s: 'Αρχή', seek: 'Ψάχνω' }, moves: [['s', '⊔', 'seek', '→'], ['seek', 'a', 'yes', 'a'], ['seek', 'b', 'seek', '→']] };
const SEEK = { lines: [['seek', '⊔']], plates: [['seek', '→'], ['no', '⊔'], ['yes', '⊔']], lies: 0 };
const M1 = { symbols: ['a', 'b'], states: ['s', 'q', 'yes'], start: 's', halts: ['yes'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'yes', 'a'], ['q', 'b', 'q', '→'], ['q', '⊔', 'q', '→']] };
const M2 = { symbols: ['a', 'b'], states: ['s', 'q', 'b', 'yes'], start: 's', halts: ['yes'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', '⊔', 'q', '→'], ['q', 'b', 'b', '→'], ['b', 'b', 'yes', 'b'], ['b', 'a', 'q', '→'], ['b', '⊔', 'q', '→']] };
const listen = () => { const log = []; return { log, on: Object.fromEntries(['ready', 'move', 'write', 'wrong', 'gap', 'halt', 'take', 'lay', 'lift', 'drop', 'swap'].map(k => [k, e => log.push([k, e])])) }; };
const kinds = log => log.map(l => l[0]);

test('the board: a line for each move, the missing one where its state is', () => {
  const r = rows(LOG, PLATES), i = r.findIndex(x => x.loose);
  assert.equal(r.length, 14); assert.deepEqual(r[i].line, ['go', '⊔']); assert.equal(r[i].only, 'last'); assert.deepEqual(r[i - 1].line, ['go', 'b']); assert.deepEqual(r[i + 1].line, ['last', 'a']);
  assert.equal(say(names, LOG.moves[0]), 'δ(Γύρνα, a) = (Γύρνα, ←)'); assert.equal(rows(LIGHTS, SEEK).at(-1).only, null);
  assert.equal(config(names, { state: 'turn', tape: '▷⊔ab', head: 1 }), '(Γύρνα, ▷⊔̲ab)');
});

test('ab by foot: the gap, the plate, and ten configurations', () => {
  const { log, on } = listen(), t = createTape(LOG, { loose: PLATES, on });
  t.walk('ab'); t.feel(4); assert.equal(log.length, 0, 'nothing begins before he stands on the ⊔');
  t.feel(1); assert.deepEqual(kinds(log), ['ready']); assert.equal(t.due.way, '→');
  t.feel(0, .2); t.feel(0, .9); t.feel(0, 1); assert.equal(log.filter(l => l[0] === 'wrong').length, 1); assert.deepEqual(log.at(-1)[1], { kind: 'way', line: ['turn', '⊔'], want: '→' });
  t.feel(1); assert.equal(t.act(), false); assert.equal(log.at(-1)[1].kind, 'move');
  t.feel(2, .1); assert.equal(t.c.state, 'first'); assert.deepEqual(t.due, { line: ['first', 'a'], way: null, sign: '⊔', same: false, state: 'wipedA', edge: false });
  t.feel(3, .8); assert.equal(log.at(-1)[1].kind, 'write'); t.feel(2);
  assert.equal(t.act(), true); assert.deepEqual(log.at(-1)[1], { at: 2, sign: '⊔', was: 'a', line: ['first', 'a'], state: 'wipedA' });
  t.feel(3, .1); t.feel(4, .1); assert.equal(log.at(-1)[0], 'gap'); assert.deepEqual(log.at(-1)[1], { line: ['go', '⊔'] }); assert.equal(t.gap, true); assert.equal(t.due, null);
  t.feel(5, 1); t.feel(4); assert.equal(log.at(-1)[0], 'gap', 'at the gap nothing is wrong');
  t.feel(null); t.take(1); t.lay(); assert.equal(t.due.way, '←');
  t.feel(4); t.feel(3); t.act(); t.feel(2);
  while (!t.halted) { const d = t.due; if (d.way) t.feel(t.c.head + (d.way === '→' ? 1 : -1)); else t.act(); }
  assert.deepEqual(log.at(-1), ['halt', { state: 'yes', yes: true, steps: 9, word: 'ab' }]); assert.equal(t.trace.length, 10);
  assert.equal(t.trace.join(' ⊢ '), '(Γύρνα, ▷⊔̲ab) ⊢ (Πρώτο, ▷⊔a̲b) ⊢ (Έσβησα a, ▷⊔⊔̲b) ⊢ (Πήγαινε, ▷⊔⊔b̲) ⊢ (Πήγαινε, ▷⊔⊔b⊔̲) ⊢ (Τελευταίο, ▷⊔⊔b̲) ⊢ (Έσβησα b, ▷⊔⊔⊔̲) ⊢ (Γύρνα, ▷⊔⊔̲) ⊢ (Πρώτο, ▷⊔⊔⊔̲) ⊢ (ΝΑΙ, ▷⊔⊔⊔̲)');
});

test('who runs over three squares in one frame has read them all', () => {
  const t = createTape({ ...LIGHTS, moves: [...LIGHTS.moves, ['seek', '⊔', 'no', '⊔']] });
  t.walk('bbb'); t.feel(1); t.feel(4); assert.equal(t.c.head, 4); assert.equal(t.steps, 3);
});

test('with → or ⊔ the word ab gets ΟΧΙ in six steps, with ← every word up to 8 letters is right', () => {
  for (const i of [0, 2]) { const t = createTape(LOG, { loose: PLATES }); t.take(i); t.lay(); const r = run(t.machine, 'ab'); assert.equal(r.state, 'no'); assert.equal(r.steps, 6); }
  const t = createTape(LOG, { loose: PLATES }); t.take(1); t.lay();
  for (const w of upTo(['a', 'b'], 8)) assert.equal(answer(t.machine, w), /^(a*)(b*)$/.test(w) && w.lastIndexOf('a') + 1 === w.length / 2 ? 'yes' : 'no', w);
});

test('the machine of the lights: it searches for ever, it answers, and with the lamps changed it answers the other way', () => {
  const t = createTape(LIGHTS, { loose: SEEK });
  assert.equal(t.laid, 0); assert.deepEqual(t.answers, ['yes']); assert.equal(answer(t.machine, 'bbbbbbb'), 'loop'); assert.equal(run(t.machine, 'bba').steps, 4);
  assert.equal(t.lift(), true); assert.equal(t.held, 0); assert.equal(t.take(1), false); t.drop(); t.take(1); t.lay();
  assert.deepEqual(t.answers, ['yes', 'no']); assert.equal(run(t.machine, 'bbbbbbb').steps, 9); assert.equal(answer(t.machine, 'bbbbbbb'), 'no');
  t.swap(true); assert.equal(answer(t.machine, 'bba'), 'no'); assert.equal(answer(t.machine, 'bbbbbbb'), 'yes');
  const s = createTape(LIGHTS, { loose: SEEK }); s.load(t.text()); assert.deepEqual(s.machine, t.machine);
  for (const bad of ['', 'x', 'null', '{"lies":[9]}', '[]']) { s.load(bad); assert.equal(s.swapped, false); assert.equal(s.held, null); }
  s.load(''); assert.equal(s.laid, 0, 'a text that is none is the beginning');
});

test('the machine runs by itself as run() says', () => {
  const t = createTape(LIGHTS, { loose: { ...SEEK, lies: 1 } }); t.start('bba'); let n = 0; while (t.advance()) n++;
  assert.equal(n, 4); assert.equal(t.c.state, 'yes'); t.start('bbb'); while (t.advance()); assert.equal(t.c.state, 'no');
});

test('two machines: which settings do what the sign says', () => {
  const m = [M1, M2], w = (order, stop, want) => wrongWord(m, { order, stop }, want);
  assert.equal(w('turns', 'one', 'or'), null); assert.equal(w('row', 'one', 'or'), 'bb'); assert.equal(w('turns', 'both', 'or'), 'a'); assert.equal(w('row', 'both', 'or'), 'a');
  assert.equal(w('turns', 'both', 'and'), null); assert.equal(w('row', 'both', 'and'), null); assert.equal(w('turns', 'one', 'and'), 'a'); assert.equal(w('row', 'one', 'and'), 'a');
  assert.equal(together(m, 'bb', { order: 'turns', stop: 'one' }).round, 3); assert.equal(together(m, 'a', { order: 'turns', stop: 'one' }).round, 2); assert.equal(together(m, 'abb', { order: 'row', stop: 'both' }).opens, true);
  const r = together(m, 'bb', { order: 'row', stop: 'one' }); assert.equal(r.opens, false); assert.equal(r.runs[1].started, false);
  assert.equal(should(m, 'b', 'or'), false); assert.deepEqual(unpack(pack({ order: 'row', stop: null })), { order: 'row', stop: null }); assert.deepEqual(unpack('{'), { order: null, stop: null });
});

const FIVE = [['λέει ΝΑΙ σε όλες', () => true], ['δεν λέει ΝΑΙ σε καμία', () => false], ['έχει a', w => w.includes('a')], ['τελειώνει σε b', w => w.endsWith('b')], ['άρτιο μήκος', w => w.length % 2 === 0]];
const catalogue = n => { const out = []; for (const w of shortlex(['a', 'b'])) { if (out.length === n) return out; out.push(w); } return out; };
test('the wall: the opposite of the golden lamps, and the list with the complements', () => {
  const words = catalogue(5), list = FIVE.map(([name, f]) => ({ name, bits: words.map(f) })), w = createRows({ words, rows: list });
  assert.deepEqual(words, ['', 'a', 'b', 'aa', 'ab']); assert.equal(w.bits, '10001'); assert.deepEqual(w.check(), { i: 0, row: 0, word: 'ε' });
  for (let i = 0; i < 5; i++) { w.flip(i); assert.equal(w.check()?.i ?? null, i < 4 ? i + 1 : null); }
  assert.equal(w.bits, '01110'); for (let k = 0; k < 5; k++) assert.notEqual(w.differs(k), null);
  w.load('011'); assert.equal(w.bits, '10001'); w.load('01110'); assert.equal(w.check(), null);
  const six = catalogue(6), three = createRows({ words: six, rows: FIVE.slice(0, 3).map(([name, f]) => ({ name, bits: six.map(f) })) }), both = createRows({ words: six, rows: three.with(), from: 'dark' });
  assert.deepEqual(both.rows.map(r => r.bits), ['111111', '000000', '000000', '111111', '010111', '101000']); assert.equal(both.bits, '000000');
  both.set('011001'); assert.equal(both.check(), null); assert.equal(both.other, '100110'); assert.equal(both.both, '111111');
});

test('a row of the wall that is there already is no reason to be content: check() asks for the opposite of the golden lamps', () => {
  const words = catalogue(5), w = createRows({ words, rows: FIVE.map(([name, f]) => ({ name, bits: words.map(f) })) });
  w.set('01011'); assert.deepEqual(w.check(), { i: 2, row: 2, word: 'b' }); assert.equal(w.differs(2), null);
  assert.equal(w.set('0101'), false); assert.equal(w.set('01x11'), false); assert.equal(w.bits, '01011'); w.clear(); assert.equal(w.bits, '10001');
});

test('a person who writes with chalk: squares without a machine, and beyond the end', () => {
  const t = createTape(null, { plain: true, word: 'ab' });
  assert.deepEqual(t.signs, ['a', 'b']); t.write(0, ' '); t.write(3, 'a'); assert.deepEqual(t.signs, [' ', 'b', ' ', 'a']); assert.equal(t.due, null); assert.equal(t.halted, false);
});

test('on ▷ the machine goes right, whatever the table says', () => {
  const t = createTape({ symbols: ['a'], states: ['s', 'yes'], start: 's', halts: ['yes'], moves: [['s', '⊔', 's', '←'], ['s', 'a', 'yes', 'a']] }), { log, on } = listen();
  t.advance(); assert.equal(t.c.head, 0); assert.equal(t.due.edge, true); assert.equal(t.advance().way, '→'); assert.equal(t.c.head, 1);
  const foot = createTape({ symbols: ['a'], states: ['s', 'yes'], start: 's', halts: ['yes'], moves: [['s', '⊔', 's', '←'], ['s', 'a', 'yes', 'a']] }, { on });
  foot.walk('a'); foot.feel(1); foot.feel(0); assert.equal(foot.act(), false); assert.equal(log.at(-1)[1].kind, 'edge');
});

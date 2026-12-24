/* What happens on the plateau, without a picture (src/courses/k25/plateau/play.js, lines.js, papers.js): the machines against their languages, whatever may go wrong
   with a plate, a shelf, the wall and the levers, a goal line for every state, how long people talk, and the two sheets. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/courses/k25/plateau/lines.js';
import { JUL14_3, JUN26_3 } from '../src/courses/k25/plateau/papers.js';
import { DIARY, EMPTY, GATES, JUNE_WALL, LAMPS, LIGHTS, PLATES, RIBBONS, SEEK, TODAY, WALL, checkDiary, checkGate, checkLights, fits, goal, lampSkill, missing, yes } from '../src/courses/k25/plateau/play.js';
import { createTape } from '../src/courses/k25/land/striphands.js';
import { createRows } from '../src/courses/k25/land/rows.js';
import { wrongWord } from '../src/courses/k25/land/turns.js';
import { next, skills } from '../src/courses/k25/practice/index.js';
import { skill } from '../src/courses/k25/skills/index.js';
import { answer, problems, run } from '../src/theory/turing.js';
import { upTo } from '../src/theory/words.js';
import { plain } from '../src/ui/maths.js';
import { sheetProblems } from '../src/ui/marking.js';

const withPlate = (m, loose, i) => { const t = createTape(m, { loose }); if (t.lift()) t.drop(); t.take(i); t.lay(); return t.machine; };

test('the diary and the lights: only the right plate is right, and what is said of the others is so', () => {
  for (const i of [0, 1, 2]) {
    const m = withPlate(DIARY, PLATES, i);
    assert.deepEqual(problems(m).filter(p => !/^wiped/.test(p.state)), []);   /* after wiping it always stands on ⊔ */
    assert.equal(!checkDiary(i), upTo(['a', 'b'], 7).every(w => answer(m, w) === (yes(w) ? 'yes' : 'no')));
    if (checkDiary(i)) { assert.equal(answer(m, 'ab'), 'no'); assert.ok(L.GAP.wrong[i]); }
    const s = withPlate(LIGHTS, SEEK, i), good = upTo(['a', 'b'], 7).every(w => answer(s, w) === (w.includes('a') ? 'yes' : 'no'));
    assert.equal(!checkLights(i), good); if (!good) assert.ok(L.POST.wrong[i]); assert.equal(answer(s, 'bba'), 'yes');
  }
  assert.equal(answer(withPlate(DIARY, PLATES, 1), 'aab'), 'no'); assert.equal(answer(withPlate(LIGHTS, SEEK, 0), TODAY), 'loop'); assert.equal(run(withPlate(LIGHTS, SEEK, 1), TODAY).steps, 9);
});

test('the shelves: one ribbon has one shelf, and every other shelf has a reason', () => {
  assert.deepEqual(EMPTY, [2, 4, 3]);
  for (const w of RIBBONS) for (const s of EMPTY) { const no = fits(w, s); assert.equal(no === null, s === EMPTY[RIBBONS.indexOf(w)]); if (no) { const t = L.SHELVES[no]; assert.ok(typeof t === 'function' ? t(w) : t); } }
});

test('the wall: the rows are those of the document, and the missing ones are the opposite of the golden lamps', () => {
  assert.deepEqual(WALL.rows.map(r => r.bits), ['11111', '00000', '01011', '00101', '10011']); assert.equal(missing(WALL.rows), '01110');
  const june = createRows(JUNE_WALL), all = createRows({ ...JUNE_WALL, rows: june.with() });
  assert.deepEqual(all.rows.map(r => r.bits), ['111111', '000000', '000000', '111111', '010111', '101000']); assert.equal(missing(all.rows), '011001');
});

test('the gate: the trial finds every wrong setting on the words that are tried', () => {
  for (const want of ['or', 'and']) for (const order of ['row', 'turns']) for (const stop of ['one', 'both']) {
    const no = checkGate({ order, stop }, want), bad = wrongWord(GATES, { order, stop }, want);
    assert.equal(no === null, bad === null, `${want} ${order} ${stop}`);
    if (no) { const t = L.GATE[no.kind]; assert.ok(typeof t === 'function' ? t(no.word) : t); }
  }
  assert.equal(checkGate({ order: 'row', stop: 'one' }, 'or').blame, 'order'); assert.equal(checkGate({ order: 'turns', stop: 'both' }, 'or').blame, 'stop'); assert.equal(checkGate({ order: 'turns', stop: 'one' }, 'or'), null);
});

test('there is a goal in every state, with a verb, and short enough for a phone', () => {
  const seen = new Set(), S = { pavlos: true, xenia: true };
  const mems = [{}, { pavlos: 1 }, { little: 1, pavlos: 1 }, { pavlos: 1, little: true, yes: true }, { strip: true }, { xenia: 1 }, { xenia: 1, bba: true }, { xenia: 1, bba: true, today: true }, { xenia: 1, lights: true }, { lights: true, swapped: true, strip: true }, { shelves: 1 }, { shelves: 1, shelved: 2 }, { shelves: 1, shelved: 3 }, { shelved: 3, diagonal: true },
    ...[1, 2, 3, 4, 5].map(june => ({ shelved: 3, diagonal: true, june })), { strip: true, swapped: true, sheets: { pavlos: true } }, { opened: true }, { opened: true, chosen: true }, ...[0, 1, 2, 3].map(july => ({ opened: true, inner: true, july })), { strip: true, swapped: true, opened: true, inner: true, sheets: S }];
  const row = ['go', 'b'], due = (way, sign) => ({ line: row, way, sign });
  const nows = [{}, { wiped: 'a' }, { wiped: 'b' }, { diary: { ready: true, steps: 0, due: due('→', null) } }, { diary: { ready: true, steps: 1, due: due(null, '⊔') } }, { diary: { ready: true, steps: 3, due: due('→', null) } }, { diary: { ready: true, steps: 5, gap: true } }, { diary: { held: 0 } }, { bad: { diary: { plate: 0 } } }, { diary: { ready: true, steps: 9 } },
    { post: { laid: 0 } }, { post: { laid: null } }, { post: { held: 2 } }, { post: { laid: 1 } }, { bad: { post: { plate: 2 } }, post: { laid: 2 } }, { carries: 'ab' }, { wall: { same: { i: 0, word: 'ε', row: 0 } } }, { wall: { same: { i: 2, word: 'b', row: 2 } } }, { bad: { wall: { i: 2, word: 'b', row: 2 } } }, { wall: { same: null } },
    { gate: { order: 'row', stop: null } }, { gate: { order: 'turns', stop: 'one' } }, { gate: { order: 'turns', stop: 'both' } }, { bad: { gate: { blame: 'order' } } }, { bad: { gate: { blame: 'stop' } } }, { busy: 'Κοίτα το φανάρι' }];
  for (const mem of mems) for (const area of ['station', 'yard', 'road', 'post', 'shelves', 'gate']) for (const n of nows) {
    const g = goal(mem, { area, ...n }); assert.ok(g?.text, JSON.stringify([mem, area, n])); assert.ok(!/undefined|null|NaN/.test(g.text), g.text); assert.ok('at' in g); seen.add(g.text);
  }
  for (const t of seen) assert.ok(plain(t).length <= 62, `${plain(t).length}: ${t}`);
  assert.ok(seen.size > 40);
});

test('people say one thing at a time, and never more than 45 words before he does something', () => {
  const words = t => plain(t).split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length, W = 'aa', groups = [];
  const go = (o, path) => {
    if (o == null || typeof o === 'boolean') return;
    if (typeof o === 'function') return go(o(W, 3), path);
    if (typeof o === 'string') return void groups.push([path, [o]]);
    const talk = Array.isArray(o) && o.every(x => typeof x === 'string' || Array.isArray(x) && x.length === 2 && /^(granny|pavlos|xenia)$/.test(x[0]));
    if (talk) return void groups.push([path, o.map(x => Array.isArray(x) ? x[1] : x)]);
    for (const [k, v] of Object.entries(o)) if (k !== 'at' && k !== 'lit') go(v, `${path}.${k}`);
  };
  for (const [k, v] of Object.entries(L)) if (!['TELESCOPE', 'SIGNS', 'CLAIM', 'FORMULA'].includes(k)) go(v, k);
  for (const [path, g] of groups) { const n = g.reduce((s, t) => s + words(t), 0); assert.ok(n <= 45, `${path}: ${n}`); for (const t of g) { assert.ok(words(t) <= 15, `${path}, ${words(t)}: ${t}`); assert.ok(!/Λάθος[.!]/.test(t)); } }
  assert.ok(groups.length > 50);
});

test('the sheets hold what they promise, and every skill and exercise is there', () => {
  for (const s of [JUN26_3, JUL14_3]) assert.deepEqual(sheetProblems(s), [], s.title);
  for (const id of ['tape-head', 'machine-run', 'runs-forever', 'recursive-language', 'recursively-enumerable', 'countable-list', 'finite-description', 'diagonal', 'diagonal-proof', 'countable-or-not', 'run-in-turns', 'recursive-closure', 'cf-recursive']) assert.ok(skill(id), id);
  for (const s of [JUN26_3, JUL14_3]) for (const p of s.parts) for (const x of [...p.steps ?? [], ...p.wrong ?? [], ...Object.values(p.gaps ?? {})]) if (x.skill) assert.ok(skill(x.skill), x.skill);
  assert.equal(LAMPS.length, 22);
  const got = new Set(LAMPS.map(l => l.skill)); for (const i of LAMPS.keys()) for (const n of [2, 5]) got.add(lampSkill(i, n, true).skill);
  assert.deepEqual(skills('plateau').filter(s => !got.has(s)), []);
  for (const i of LAMPS.keys()) { const x = next({ region: 'plateau', ...lampSkill(i), seed: i }); assert.ok(x.ask); assert.ok(!x.answers || x.answers.length <= 4, x.skill); }
});

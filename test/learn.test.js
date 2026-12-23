/* What the game thinks the player knows. First the rules one by one, then three players who play for real: one with a gap deep down,
   one who knows the course, one who guesses. They play on a small made-up map, and on the map of Κ25 when it is there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createLearn } from '../src/game/learn.js';
import { createSave } from '../src/game/save.js';

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];

/* ---------- Maps ---------- */
/** The same functions as src/courses/k25/skills/index.js, over a given list of { id, needs, traps }. */
function mapOf(SKILLS) {
  const by = new Map(SKILLS.map(s => [s.id, s])), under = new Map();
  const below = id => under.get(id) ?? (under.set(id, [...new Set(by.get(id).needs.flatMap(n => [...below(n), n]))]), under.get(id));
  const at = (known, id) => known.get(id) ?? 0, grade = known => 10 * SKILLS.reduce((n, s) => n + at(known, s.id), 0) / SKILLS.length;
  return { SKILLS, skill: id => by.get(id), below, grade, readiness: known => ({ '2026-06': grade(known) / 10 }),
    gap(id, signs, known) {
      for (const s of [id, ...below(id)]) for (const trap of by.get(s).traps) if (signs.includes(trap.sign) && trap.fix) return { skill: trap.fix, trap };
      const skill = below(id).find(b => at(known, b) < .6);
      return skill ? { skill, trap: null } : at(known, id) < .6 ? { skill: id, trap: null } : null;
    } };
}
/** Six floors of ten. Every skill stands on one to three of the floor below, and has a trap for each of them. */
const FLOORS = mapOf((() => {
  const all = [];
  for (let floor = 0; floor < 6; floor++) for (let i = 0; i < 10; i++) {
    const needs = floor ? [...new Set(Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => `s${floor - 1}${Math.floor(rnd() * 10)}`))] : [];
    all.push({ id: `s${floor}${i}`, needs, traps: needs.map(fix => ({ sign: `s${floor}${i} without ${fix}`, fix })) });
  }
  return all;
})());
const SMALL = mapOf([['set', []], ['word', []], ['dfa', ['set', 'word']], ['nfa', ['dfa']], ['pump', ['nfa']]].map(([id, needs]) => ({ id, needs, traps: id === 'nfa' ? [{ sign: 'one-path', fix: 'set' }] : [] })));

const REAL = new URL('../src/courses/k25/skills/index.js', import.meta.url), maps = { 'a made-up map': FLOORS };
if (existsSync(REAL)) try { maps['the map of Κ25'] = await import(REAL); } catch (e) { console.log(`The map of Κ25 does not load yet (${e.message})`); }

const begin = (skills = SMALL, store = {}) => createLearn({ skills, store, now: () => 1 });
const times = (n, f) => { for (let i = 0; i < n; i++) f(); };

/* ---------- The rules ---------- */
test('a win raises a skill, a harder win raises it more, and it says what the player has just come to know', () => {
  const luck = begin(), one = begin(), exam = begin(), above = begin();
  luck.won('set', { hard: .5 }); above.won('set', { hard: 3 });
  assert.deepEqual(one.won(['set']), []); assert.deepEqual(exam.won(['set'], { hard: 2 }), ['set']);
  const s = [luck, one, exam, above].map(l => l.strength('set'));
  assert.ok(0 < s[0] && s[0] < s[1] && s[1] < s[2] && s[2] < s[3] && s[3] === 1, s.join());
  assert.ok(!one.knows('set') && exam.knows('set'));
  assert.deepEqual(one.won(['set']), ['set']); assert.deepEqual(one.won(['set']), [], 'news only once');
  times(50, () => { one.won('set'); luck.won('set', { hard: .5 }); });
  assert.equal(one.strength('set'), 1); assert.ok(luck.knows('set') && luck.strength('set') < 1, 'luck alone never fills it');
  times(9, () => above.won('set', { hard: .5 })); assert.equal(above.strength('set'), 1, 'and takes nothing back');
});

test('a loss lowers it a little, and the next win counts fully: as if the loss had never been', () => {
  const l = begin(), never = begin();
  times(2, () => { l.won('set'); never.won('set'); });
  l.lost('set');
  assert.ok(l.strength('set') < never.strength('set') && l.strength('set') > never.strength('set') * .7);
  l.won('set'); never.won('set');
  assert.equal(l.strength('set'), never.strength('set'));
  times(100, () => l.lost('set')); times(4, () => l.won('set'));
  assert.ok(l.knows('set'), 'after a hundred losses, four wins');
});

test('a hard win vouches for all that lies below, except where there is a loss that has not been made up for', () => {
  const l = begin();
  l.lost('word');
  assert.deepEqual(l.won(['nfa'], { hard: 2 }).sort(), ['dfa', 'nfa', 'set']);
  assert.ok(!l.knows('word') && !l.knows('pump'));
  const easy = begin(); times(3, () => easy.won('nfa'));
  assert.deepEqual([...easy.known().keys()], ['nfa'], 'an easy win proves nothing more');
});

test('stuck: after two losses at one spot, by the sign of the mistake, and never empty-handed', () => {
  const l = begin(), spot = 'gate-3';
  l.lost('nfa', { spot }); l.lost('nfa', { spot: 'elsewhere' });
  assert.equal(l.stuck(spot), null); assert.equal(l.stuck('never been'), null);
  l.lost('nfa', { spot, sign: 'one-path' });
  assert.equal(l.stuck(spot).skill, 'set'); assert.equal(l.stuck(spot).trap.sign, 'one-path');
  l.won('set');
  assert.equal(l.stuck(spot), null, 'they trained what was missing: two new tries');
  times(2, () => l.lost('nfa', { spot })); assert.equal(l.stuck(spot).skill, 'set', 'without a sign, the lowest that is missing');
  l.won('nfa', { spot }); assert.equal(l.stuck(spot), null);
  const knows = begin(); knows.won('pump', { hard: 3 }); times(2, () => knows.lost('pump', { spot }));
  assert.equal(knows.stuck(spot).skill, 'pump', 'nothing below is missing, so it is the skill itself');
});

test('a mistake that goes on after the training leads to the skill they are losing at, and shows the same trap', () => {
  const l = begin(), spot = 'gate-3', fail = () => { times(2, () => l.lost('nfa', { spot, sign: 'one-path' })); return l.stuck(spot); };
  assert.equal(fail().skill, 'set'); assert.equal(l.stuck(spot).skill, 'set', 'asking twice changes nothing');
  l.won('set'); assert.ok(!l.knows('set'));
  for (let i = 0; i < 3; i++) {
    const { skill, trap } = fail();
    assert.equal(skill, 'nfa'); assert.equal(trap.sign, 'one-path');
    l.won('nfa', { spot: 'training' }); assert.equal(l.stuck(spot), null);
  }
  l.won('nfa', { spot }); assert.equal(fail().skill, 'nfa', 'they were sent there once');
  const other = begin(); times(2, () => other.lost('nfa', { spot, sign: 'one-path' })); other.won('set', { spot, hard: 2 });
  times(2, () => other.lost('nfa', { spot: 'elsewhere', sign: 'one-path' })); assert.equal(other.stuck('elsewhere').skill, 'set', 'another spot has not sent them yet');
  const full = begin(); full.won('set', { hard: 3 }); times(2, () => full.lost('nfa', { spot, sign: 'one-path' }));
  assert.deepEqual(full.stuck(spot), { skill: 'nfa', trap: SMALL.skill('nfa').traps[0] }, 'nothing is left to train there');
});

test('a win at a spot is for good: an older file, or another tab, does not bring the trouble back', () => {
  const save = () => createSave({ store: () => ({ getItem: () => null, setItem() {} }), now: () => 1 }), spot = 'g';
  for (const later of [false, true]) for (const lost of [1, 2, 30, 150]) for (const asked of [false, true]) {
    const a = save(), store = a.course('k25').skills, l = begin(SMALL, store);
    times(lost, () => l.lost('nfa', { spot })); if (asked) l.stuck(spot);
    const old = a.text().replace('"when": 0', `"when": ${later ? 9e11 : 0}`);
    l.won('nfa', { spot, hard: 2 });
    a.merge(old); assert.equal(l.stuck(spot), null);
    l.lost('nfa', { spot }); a.merge(old); assert.equal(l.stuck(spot), null, 'one loss is one loss');
    l.lost('nfa', { spot }); a.merge(old); assert.ok(l.stuck(spot));
    l.won('nfa', { spot }); a.merge(old); assert.equal(l.stuck(spot), null);
    /* The other way round: the old computer hears of the win. */
    const b = save(); b.merge(old); b.merge(a.text()); assert.equal(begin(SMALL, b.course('k25').skills).stuck(spot), null);
  }
  /* Beaten here without a single loss, lost at there. */
  const a = save(), b = save(), l = begin(SMALL, a.course('k25').skills);
  l.won('nfa', { spot }); times(5, () => begin(SMALL, b.course('k25').skills).lost('nfa', { spot }));
  a.merge(b.text()); assert.equal(l.stuck(spot), null);
});

test('a wrong id, or a memory full of rubbish, never stops the game', t => {
  const said = t.mock.method(console, 'error', () => {});
  const l = begin(SMALL, { set: null, word: 'x', dfa: { won: 1e9, open: 'no' }, nfa: { won: -5, open: 99 }, 'gone-skill': { won: 3 }, '@a': 7, '@b': { n: 1e999, text: '{"times":5,"skills":["nfa",7,"gone-skill"],"signs":null,"sent":{},"been":"x"}' }, '@c': { n: 'x', text: '{' }, '@d': null });
  assert.deepEqual([...l.known()], [['dfa', 1]]);
  l.won(['dfaa', 'set'], { hard: NaN }); l.lost(['dfaa'], { spot: 'a' });
  l.lost('nfa', { spot: 'c' }); l.lost('nfa', { spot: 'd' }); assert.equal(l.stuck('c'), null);
  assert.equal(said.mock.callCount(), 2); assert.match(said.mock.calls[0].arguments[0], /dfaa/);
  assert.equal(l.stuck('a'), null); assert.equal(l.stuck('b').skill, 'set', 'one win is not enough yet');
  l.lost('word', { spot: 'a' }); l.won('word', { spot: 'b' });
  assert.ok(l.strength('set') > 0 && l.grade() > 0);
});

test('two computers: after joining, of every skill the better is left', () => {
  const save = () => createSave({ store: () => ({ getItem: () => null, setItem() {} }), now: () => 1 }), [a, b] = [save(), save()];
  const [la, lb] = [a, b].map(s => begin(SMALL, s.course('k25').skills));
  la.won('nfa', { hard: 2 }); times(3, () => la.lost('word')); lb.won('word', { hard: 3 }); lb.lost('nfa', { spot: 'x' });
  const best = SMALL.SKILLS.map(({ id }) => Math.max(la.strength(id), lb.strength(id)));
  assert.ok(a.merge(b.text()).ok);
  SMALL.SKILLS.forEach(({ id }, i) => assert.ok(la.strength(id) >= best[i], id));
});

test('whatever happens, a win never lowers anything, a loss never raises anything, and all stays between 0 and 1', () => {
  const l = begin(FLOORS), all = FLOORS.SKILLS.map(s => s.id), look = () => all.map(l.strength);
  for (let i = 0, was = look(); i < 1500; i++) {
    const win = rnd() < .5, ids = [pick(all), pick(all)];
    win ? l.won(ids, { spot: 'a', hard: pick([.5, 1, 2, 3]) }) : l.lost(ids, { spot: 'a' });
    const is = look();
    assert.ok(is.every((s, k) => s >= 0 && s <= 1 && (win ? s >= was[k] : s <= was[k])));
    was = is;
  }
});

/* ---------- Three players ---------- */
/** truth: a Set of what they can really do. luck: how often they win something that they cannot do. */
function player(skills, truth, { luck = 0, slip = 0 } = {}) {
  const l = begin(skills), can = id => truth.has(id);
  /** Plays one spot, up to `tries` times or until a win. Returns whether they won, and how many tries it took. */
  function play(id, { hard = 1, tries = 1, sign } = {}) {
    for (let n = 1; n <= tries; n++) {
      if (rnd() < (can(id) ? 1 - slip : luck)) { l.won([id], { spot: id, hard }); return { won: true, n }; }
      l.lost([id], { spot: id, sign });
    }
    return { won: false, n: tries };
  }
  return { l, can, play };
}

for (const [where, skills] of Object.entries(maps)) {
  const ids = skills.SKILLS.map(s => s.id), below = new Map(ids.map(i => [i, skills.below(i).map(b => b.id ?? b)]));
  const over = i => ids.filter(j => below.get(j).includes(i)), tops = ids.filter(i => !over(i).length);

  test(`${where}: a beginner with one gap deep down is led to it, and gets through`, () => {
    /* They try something high up, and cannot, because of one thing far below it. All the rest of what it stands on they know. */
    const cases = ids.filter(i => below.get(i).length >= 5).map(top => ({ top, gap: below.get(top)[0] })).slice(-12);
    assert.ok(cases.length);
    for (const { top, gap } of cases) {
      const truth = new Set(ids.filter(i => i !== gap && !below.get(i).includes(gap))), { l, can, play } = player(skills, truth), named = [];
      for (;;) {
        assert.ok(!play(top, { tries: 2 }).won);
        const { skill } = l.stuck(top), want = skill.id ?? skill;
        named.push(want);
        assert.ok(below.get(top).includes(want) && !l.knows(want), `sent to ${want}, which they had already shown`);
        if (!can(want)) break;
        for (let n = 0; !l.knows(want); n++) { assert.ok(n < 2, 'two easy wins are enough for what they know'); play(want); }
      }
      assert.equal(named.at(-1), gap, 'they were never sent higher than what is missing');
      assert.ok(named.length <= below.get(top).length && new Set(named).size === named.length, 'and nowhere twice');
      truth.add(gap); over(gap).forEach(i => truth.add(i));   /* they train there, and now the rest makes sense */
      assert.ok(play(gap, { tries: 1 }).won && play(top, { hard: 2 }).won);
      play(top); assert.ok(l.knows(top), 'and what they lost on the way does not hold them back');
    }
  });

  test(`${where}: a mistake that says what is wrong leads straight there, without a detour`, () => {
    const cases = skills.SKILLS.flatMap(s => s.traps.filter(t => t.fix && below.get(s.id).includes(t.fix)).map(trap => ({ top: s.id, trap }))).slice(0, 80);
    assert.ok(cases.length);
    for (const { top, trap } of cases) {
      const { l, play } = player(skills, new Set());
      play(top, { tries: 2, sign: trap.sign });
      const found = l.stuck(top);
      assert.equal(found.skill.id ?? found.skill, trap.fix); assert.ok(found.trap);
    }
  });

  test(`${where}: no mistake sends anybody twice to what they have already trained, or to what they know fully`, () => {
    const all = skills.SKILLS.flatMap(s => s.traps.map(trap => ({ top: s.id, trap })));
    for (const { top, trap } of all) for (const full of [false, true]) {
      const l = begin(skills), named = [];
      if (full) below.get(top).forEach(b => l.won(b, { hard: 3 }));
      for (let round = 0; round < 4; round++) {
        times(2, () => l.lost(top, { spot: 'x', sign: trap.sign }));
        const g = l.stuck('x'), skill = g.skill.id ?? g.skill;
        assert.equal(g.trap?.sign, trap.sign); named.push(skill);
        l.won(skill, { spot: 'training' });
      }
      assert.ok(named.slice(1).every(i => i === top), `${top}, «${trap.sign}»: ${named}`);
      if (full && below.get(top).includes(trap.fix)) assert.equal(named[0], top);
    }
  });

  test(`${where}: somebody who knows the course plays only the hardest, and the game believes them`, () => {
    let tries = 0, sent = 0;
    const { l, play } = player(skills, new Set(ids), { slip: .08 });
    for (const top of tops) for (let won = false; !won; tries++) { won = play(top, { hard: 2 }).won; if (!won && l.stuck(top)) sent++; }
    assert.ok(tries <= tops.length * 1.35 + 2, `${tries} tries for ${tops.length}`);
    assert.ok(sent <= 3 + tops.length * .03, `sent to train ${sent} times`);
    const missed = ids.filter(i => !l.knows(i));
    assert.ok(missed.length <= ids.length * .05, `not believed: ${missed}`);
    assert.ok(l.grade() > 6);
  });

  test(`${where}: somebody who guesses is not believed, is shown the way every time, and can always come back`, () => {
    for (const [luck, hard] of [[.33, .5], [.5, .5], [.12, 2]]) {   /* one of three doors, a coin, an exam question */
      const truth = new Set(), { l, play } = player(skills, truth, { luck });
      let stuck = 0;
      for (let round = 0; round < 12; round++) for (const i of ids) {
        play(i, { hard });
        const s = l.stuck(i);
        if (s) { stuck++; assert.ok(skills.skill(s.skill.id ?? s.skill)); }
      }
      const fooled = ids.filter(l.knows).length / ids.length;
      assert.ok(fooled < .15, `luck ${luck}: believed for ${Math.round(fooled * 100)}%`);
      assert.ok(stuck > ids.length, 'the way was shown again and again');
      /* The day they stop guessing. */
      ids.forEach(i => truth.add(i));
      for (const i of ids) { for (let n = 0; n < 4 && !l.knows(i); n++) play(i); assert.ok(l.knows(i), `${i} is still held against them`); }
    }
  });
}

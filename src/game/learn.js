/* What the player knows, judged only by what they do. The maths, in three lines:

   1. Every skill is a bar of three cells. A win fills one, a hard win two, one above the exam three. Strength is how full the bar is.
      Where luck is enough, a win fills half a cell, and never the third: a coin also wins now and then.
   2. A loss makes the bar one cell longer, so a little emptier. The next win takes that cell away: lose, then win, and it is as if
      you had never lost. Only whoever loses far more often than they win stays low, and that is what guessing looks like.
   3. From .6 up, you know it. Whoever wins something hard must also know what it stands on, so all of that fills up too, at least
      to two cells, except where there is a loss that has not been made up for.

   createLearn({ skills, store, now })
     skills   src/courses/k25/skills/index.js      store   save.course('k25').skills, kept here: { 'dfa-build': { won, open, when } }.
              open counts the longer cells below zero, so that of two joined saves the better bar stays (src/game/save.js).
              '@gate-3': { n, text } is the trouble the player has at that spot. n is 100 for every round, and one more for every step in
              it. A win ends the round and the key stays, so an older save, or another tab, cannot bring back what has been beaten.
              text: { times, skills, signs } since then, sent: where we sent them, been: where they were sent and won
   learn.won(ids, { spot, hard })   hard: .5 when luck is enough (one of two or three answers), so say it! 1 is usual, 2 like the exam, 3 above it.
                                    Returns the ids that the player has just come to know, with those that a hard win vouched for
   learn.lost(ids, { spot, sign })  spot: where, the same name every time. sign: the kind of mistake, from the traps of the skill
   learn.strength(id)   0 to 1        learn.knows(id)        learn.known()   Map of id → strength, for all that has any
   learn.stuck(spot)    after two losses there without a win: { skill, trap }, what is missing and which mistake shows it. Otherwise
                        null. It is never empty-handed: if nothing below is missing, it is the skill itself. Once the player has won
                        what it named, that spot starts again from nothing: two new tries. A mistake that goes on after that, or
                        that points to something they know fully, leads to the skill they are losing at, with the same trap
   learn.grade()        learn.readiness()     what the skill map makes of all this
   After won, lost and stuck, call save.keep(). None of these is for every frame. */

const CELLS = 3, KNOWN = .6;
const LUCK = 2;    /* cells, at most, from wins that luck can explain */
const OPEN = 6;    /* we do not remember more losses than this: from there, four wins bring anybody back */
const TRIES = 2;   /* losses at one spot before we say what is missing */
const SIGNS = 6;   /* the last mistakes at a spot */
const ROUND = 100; /* steps in one round at a spot */

const id = skill => skill?.id ?? skill;
const number = (v, low, high) => Math.min(high, Math.max(low, +v || 0));

export function createLearn({ skills, store, now = Date.now }) {
  const real = i => { try { return !!skills.skill(i); } catch { return false; } };
  /** A mistyped id must not pass unnoticed, but it must not stop the game either. */
  const clean = ids => [ids].flat().map(id).filter(i => real(i) || void console.error(`No such skill: ${i}`));

  const read = i => ({ won: number(store[i]?.won, 0, CELLS), open: number(store[i]?.open, -OPEN, 0) });
  const strength = i => { const { won, open } = read(i); return won / (CELLS - open); };
  const knows = i => strength(i) >= KNOWN;
  function set(i, won, open) { store[i] = Object.assign(Object(store[i]), { won: number(won, 0, CELLS), open: number(open, -OPEN, 0), when: now() }); }

  /** All that a skill stands on, however far down. */
  function under(i, all = new Set()) {
    for (const b of skills.below(i) ?? []) if (!all.has(id(b))) { all.add(id(b)); under(id(b), all); }
    return all;
  }
  const spots = () => Object.keys(store).filter(k => k[0] === '@');
  const list = v => Array.isArray(v) ? v.filter(w => typeof w === 'string') : [];
  function trouble(k) {
    let t = null;
    if (store[k]?.text) try { t = JSON.parse(store[k].text); } catch { /* as if nothing had happened there */ }
    return { times: number(t?.times, 0, ROUND), skills: list(t?.skills), signs: list(t?.signs), sent: t?.sent ?? null, been: list(t?.been) };
  }
  const steps = k => Math.floor(number(store[k]?.n, 0, 1e12));
  /** One step further in the round. After ROUND of them it stays the last. */
  function step(k, t) { const n = steps(k); store[k] = { n: n % ROUND === ROUND - 1 ? n : n + 1, text: JSON.stringify(t) }; }
  function beat(k, been) { store[k] = { n: (Math.floor(steps(k) / ROUND) + 1) * ROUND, text: been.length ? JSON.stringify({ been }) : '' }; }

  function send(k, t, skill, trap) {
    if (t.sent !== skill) step(k, { ...t, sent: skill });
    return { skill, trap };
  }

  const learn = {
    strength, knows,
    won(ids, { spot, hard = 1 } = {}) {
      const mine = clean(ids), size = number(hard, .25, CELLS), lower = new Set(), had = new Set();
      const before = i => { if (knows(i)) had.add(i); };
      for (const i of mine) {
        before(i);
        const { won, open } = read(i);
        set(i, size < 1 ? Math.max(won, Math.min(LUCK, won + size)) : won + size, open + Math.min(1, size));
        if (size >= 2 && knows(i)) under(i).forEach(b => lower.add(b));
      }
      for (const b of lower) {
        const { won, open } = read(b);
        if (mine.includes(b) || open) continue;
        before(b);
        set(b, Math.max(2, won + 1), 0);
      }
      for (const k of new Set([...spots(), ...spot ? ['@' + spot] : []])) {
        const { sent, been } = trouble(k), trained = mine.includes(sent);
        if (trained || k === '@' + spot) beat(k, trained ? [...new Set([...been, sent])] : been);
      }
      return [...mine, ...lower].filter(i => knows(i) && !had.has(i));
    },
    lost(ids, { spot, sign } = {}) {
      const mine = clean(ids);
      for (const i of mine) { const { won, open } = read(i); set(i, won, open - 1); }
      if (!spot || !mine.length) return;
      const k = '@' + spot, t = trouble(k);
      step(k, { ...t, times: t.times + 1, skills: [...new Set([...mine, ...t.skills])], signs: [...t.signs, ...sign ? [sign] : []].slice(-SIGNS) });
    },
    known: () => new Map(Object.keys(store).filter(i => i[0] !== '@' && real(i) && strength(i)).map(i => [i, strength(i)])),
    stuck(spot) {
      const k = '@' + spot, t = trouble(k);
      if (t.times < TRIES) return null;
      const known = learn.known(), there = clean(t.skills);
      const gaps = there.map(i => ({ at: i, ...skills.gap(i, t.signs, known) })).filter(g => g.skill);
      const fresh = g => !t.been.includes(id(g.skill)) && strength(id(g.skill)) < 1;
      const best = gaps.find(g => g.trap && fresh(g)) ?? gaps.find(g => g.trap) ?? gaps[0];
      if (!best) return there.length ? send(k, t, there[0], null) : null;
      return send(k, t, best.trap && !fresh(best) ? best.at : id(best.skill), best.trap);
    },
    grade: () => skills.grade(learn.known()),
    readiness: () => skills.readiness(learn.known())
  };
  return learn;
}

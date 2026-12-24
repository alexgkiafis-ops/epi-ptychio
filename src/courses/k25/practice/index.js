/* What the lanterns of the road ask: small exercises on one skill each, new ones every time, made from a seed and checked by src/theory. Pure data
   in plain Greek and no picture, so any place can put one on the ground, on a drawing or on a sheet. One file for each region, kit.js and langs.js
   for what they share. Whoever shows one: `const a = await byHand(game, s, x)` of hands.js. test/practice.test.js makes thousands of each kind.

     next({ region, skill, level = 1, seed = 0, not }) → {
       key          the same key is the same exercise. `not`: a key, or a list of them, that must not come again
       region, skill, level      as made. Without skill: one of the region, by the seed. A level that a skill does not have gives its nearest
       ask          what is asked, whole sentences. maths.js reads it: q_0, aⁿ
       show         null, or what to look at. show.text always has all of it in plain lines, for whoever has only a board. By show.kind:
                      machine    { machine, word?, means? }   machine.states: [{ id, name, x, y, loop }], as createFloor() and createDrawing() take it. miss:
                                 the arrow that is asked for. means: { q0: 'what is so of the word read up to here' }, a help on the first level
                      machines   { machines: [one, other] }        words   { words: ['ab' …] }       language   { language: '{aⁿbⁿ | n ≥ 0}' }
                      regex      { regex }                          equation  { left, right }         grammar    { grammar } as src/theory/grammar.js, one rule may be '?'
                      cut        { word, parts: { x, y, z } }       stack   { machine, trace }        tape       { machine, word } as src/theory/turing.js
                      table      { rows }                           text      nothing but show.text
       wants        'pick' one of the answers · 'arrow' the state the missing arrow leads to · 'word' a word he writes himself, 'ε' or '' for the empty one
       hand         null, or how he does it himself instead of choosing (doing.js). hands.js puts it on the screen, and it comes before answers
       answers      the texts to choose from, three at most, in the order to show them, null when he writes it himself. ids: state ids beside them, for 'arrow'
       best         an answer that is right
       hard         for game.won(…, { hard }): .5 where luck is enough, 1 where he does it with his hands
       check(a)     boolean. a: the text of an answer, its place in the list or its id
       why(a)       one or two sentences: what is wrong with exactly this answer, or why it is right }
     Seeds one after the other never give the same exercise twice in a row, and the same seed always gives the same one.
     REGIONS                    { coast: 'Ακτή', … }
     skills(region)             the skills that have practice there, those worth most points first      levels(skill)   how many levels it has
     regionOf(skill)            where it is practised, undefined when nothing asks for it yet */
import { dice } from './kit.js';
import coast from './coast.js';
import plain from './plain.js';
import mountain from './mountain.js';
import plateau from './plateau.js';
import tower from './tower.js';
import bag from './bag.js';

export const REGIONS = { coast: 'Ακτή', plain: 'Κάμπος', mountain: 'Βουνό', plateau: 'Οροπέδιο', tower: 'Πύργος', bag: 'Η τσάντα της γιαγιάς' };
const ALL = { coast, plain, mountain, plateau, tower, bag }, WHERE = new Map(Object.entries(ALL).flatMap(([region, make]) => Object.keys(make).map(skill => [skill, region])));

export const skills = region => Object.keys(ALL[region] ?? {});
export const regionOf = skill => WHERE.get(skill);
export const levels = skill => ALL[regionOf(skill)]?.[skill].length ?? 0;

/* Some makers throw away forty-nine of fifty: until there is one, it goes on for long. After that it only looks for another a while. */
const THROWS = 200, PATIENCE = 4000;
/** One throw after the other until something good comes that is not in `not`, and not in `near` either when there is anything else. */
function make(region, skill, level, seed, not, near = []) {
  let last = null, spare = null;
  for (let i = 0; i < (last ? THROWS : PATIENCE); i++) {
    const x = ALL[region][skill][level - 1](dice(`${skill} ${level} ${seed} ${i}`));
    if (!x) continue;
    last = { key: `${skill} ${level} ${x.ask} ${x.show?.text ?? ''} ${x.best}`.replace(/\s+/g, ' '), region, skill, level, ...x, hand: x.hand ?? null, hard: x.hand || !x.answers ? 1 : .5 };
    if (!not.includes(last.key) && !near.includes(last.key)) return last;
    if (!not.includes(last.key)) spare = last;
  }
  return spare ?? last;
}

export function next({ region, skill, level = 1, seed = 0, not = [] } = {}) {
  region = regionOf(skill) ?? (ALL[region] ? region : 'coast');
  if (!regionOf(skill)) skill = dice(`${region} ${seed}`).of(skills(region));
  level = Math.min(Math.max(1, Math.round(level) || 1), levels(skill));
  const never = [not].flat().filter(Boolean), near = [], n = Number(seed);
  /* Every odd seed looks at both its neighbours, which look at nobody: so no two in a row are the same. */
  if (Number.isInteger(n) && n % 2) near.push(...[n - 1, n + 1].map(s => make(region, skill, level, s, []).key));
  return make(region, skill, level, seed, never, near);
}

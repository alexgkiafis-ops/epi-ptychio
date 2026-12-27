/* The test floor: no music, so that every test is heard by itself, and a little air of a room, so that nobody takes the silence for a broken sound. Paper under his feet.
   The rule for tests: whatever is drawn onto the sheet comes with `pencil`, whatever is taken off it with the common `wipe` at gain .5. A layer of music a test brings itself. */
import { blip, crackle, filter, finish, hit, mix, noise, note, ring, run, shape, step, tape, thump, whoosh } from '../audio/kit.js';
import { EFFECTS as CLOCK, LOUD as LEVEL } from '../courses/k25/town/sounds.js';
import { FLOOR } from '../courses/k25/coast/sounds.js';
import { EFFECTS as YARD, LOUD as YARDS, paper } from '../courses/k25/yard/sounds.js';
import { EFFECTS as TRAIN, LOUD as VOLUME } from '../courses/k25/plain/sounds.js';
import { FLOOR } from '../courses/k25/coast/sounds.js';

export const EFFECTS = {
  cuckoo: CLOCK.cuckoo, flap: CLOCK.flap, tray: CLOCK.tray, stuck: FLOOR.EFFECTS.stuck,
  /* The latch without its chain. Just one take: neither pitch nor weight can give away which turn this was. */
  clack: () => {
    const x = mix(tape(.105), thump(346, .05, 1));
    mix(x, ring(.07, [[764, .7, .03], [1630, .35, .018], [2480, .15, .012]], .0006), .9);
    mix(x, shape(filter(noise(.02, 7), 'band', 1900, 1.2), hit(.0004, .014)), .6);
    return finish(x, .78, .0005, .03);
  },
  wind: () => {
    const x = tape(.45);
    for (let i = 0; i < 13; i++) mix(x, ring(.06, [[3100 + 240 * (i % 5), .5, .016], [5200 + 130 * (i % 3), .3, .01]], .0003), .35 + .16 * (i % 3), .025 * i + .0006 * i * i);
    return finish(x, .53, .001, .04);
  },
  pencil: YARD.pencil,   /* the same one, so it is made once for both */
  /* The step on stone, shorter and duller, and the sheet gives a breath. */
  'step-paper': () => step(100, 1400, { len: .1, extra: (x, k) => mix(x, paper(.09, 2600, 30, k + 3), .3) }),
  /* The duel: a letter on its tile, low and high as on the machines of the plain. */
  pop: () => blip(355, 622, .095), again: () => finish(ring(.55, [[1320, .6, .29], [1978, .25, .16], [3100, .14, .12]]), .6),
  yes: () => run('marimba', ['E5', 'A5'], .075, .35), no: () => note('marimba', 'B2', .43), kept: () => note('marimba', 'D3', .38),
  lost: () => finish(mix(run('marimba', ['E5', 'A5'], .075, .24), crackle(.14, 240, 2400, 33), 1.6, .115), .72),
  brush: () => finish(whoosh(.115, 800, 3600, 29), .38), paper: () => finish(paper(.32, 2900, 16, 23), .48),
  'tile-a': () => note('marimba', 'D4', .7), 'tile-b': () => note('marimba', 'A4', .7)
};
export const LOUD = { pop: .4, again: .55, yes: .55, no: .54, kept: .5, lost: .7, brush: .38, paper: .54, pencil: YARDS.pencil, 'step-paper': .55, 'tile-a': .55, 'tile-b': .5,
  cuckoo: LEVEL.cuckoo, flap: LEVEL.flap, tray: LEVEL.tray, stuck: FLOOR.LOUD.stuck, clack: .98, wind: .66 };
export const AIR = { echo: .1, beds: ['room'] };

/* The wooden train uses the plain's sounds. The letters have the same high and low notes on the drawing as they have on the track. */
for (const name of ['couple','clank','doors','pebble','crane','stone','whistle','wagon-a','wagon-b','signal']) {
  EFFECTS[name] = TRAIN[name]; LOUD[name] = VOLUME[name];
}
for (const name of ['disc','roll','stuck','unplug','reel','lift','back','mark','unmark','blame','κ','π','lay-κ','lay-π']) {
  const key = name.replace('κ','b').replace('π','a');
  EFFECTS[name] = FLOOR.EFFECTS[key]; LOUD[name] = FLOOR.LOUD[key];
}

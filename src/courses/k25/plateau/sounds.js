/* What the plateau sounds like (docs/places/plateau.md, 6). a is the low A and b the high D, as on every machine (FLOOR, coast/sounds.js). New here, each for
   game.sound(name, { x, z }):
     tick      the head goes one square          rub  the eraser on stone          pencil  one sign is written          tarp   the cover comes off the board
     lamps     2 s: ten lamps, one after the other along the road                  unlock  the padlock of the switch      shelf  a ribbon slides into its place
     signal    a door would open for this word: two glass notes up                 gate    3 s: the bars of the great gate, and the bronze of the inner door
     glint telescope question print   as on the coast
   Music: thin, with glass: the tune of the country at half its pace. calm from the start, and a layer for each thing that works again: archive lights wall gate. search: the
   tick of the machine of the lights, as long as it has not stopped. By itself: wind. */
import { creak, filter, finish, hz, latch, mix, noise, note, ring, shape, tape, takes, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { EFFECTS as COAST, FLOOR, LOUD as COAST_LOUD } from '../coast/sounds.js';
import { chords, theme } from '../land/theme.js';

const glass = (m, secs = 1.2, g = 1) => ring(secs, [[hz(m), g, secs * .45], [hz(m) * 2.76, .3 * g, secs * .2], [hz(m) * 5.4, .1 * g, secs * .08]], .002);
const breath = (len, f, q, seed) => shape(filter(noise(len, seed), 'band', f, q), t => Math.min(1, t / (len * .3)) * Math.max(0, 1 - t / len));
const shared = ['glint', 'telescope', 'question', 'print'], of = (from, names) => Object.fromEntries(names.map(n => [n, from[n]]));

export const EFFECTS = {
  ...FLOOR.EFFECTS, ...of(COAST, shared),
  tick: () => takes(3, k => { const x = tape(.16); mix(x, latch(k + 2), .7); mix(x, thump(260, .04, k), .6, .01); return finish(x, .5, .0004, .03); }),
  rub: () => takes(2, k => { const x = tape(.62); for (let i = 0; i < 3; i++) mix(x, breath(.18, 1500 + 260 * (i % 2), .7, k * 5 + i), .9, i * .16); return finish(x, .4, .003, .08); }),
  pencil: () => takes(3, k => { const x = tape(.34); mix(x, thump(520, .02, k), .5); mix(x, breath(.2, 3400, .8, k * 3 + 1), .8, .02); mix(x, breath(.1, 2900, .8, k * 3 + 2), .6, .2); return finish(x, .45, .001, .05); }),
  tarp: () => { const x = tape(1.2); mix(x, whoosh(.8, 300, 1300, 4), .9); for (let i = 0; i < 5; i++) mix(x, thump(110 + 14 * i, .07, i), .4, .2 + i * .12); return finish(x, .6, .002, .15); },
  lamps: () => { const x = tape(3.6); [62, 66, 69, 74, 78, 81, 86, 90, 93, 98].forEach((m, i) => { mix(x, latch(i), .25, i * .24); mix(x, glass(m, 1.1, .5), .4, i * .24 + .02); }); return finish(x, .7, .001, .4); },
  unlock: () => { const x = tape(.6); mix(x, latch(3), .8); mix(x, latch(5), .8, .13); mix(x, ring(.4, [[1320, .5, .12], [2870, .3, .07]], .0006), .4, .15); return finish(x, .6, .0005, .08); },
  shelf: () => takes(2, k => { const x = tape(.5); mix(x, breath(.28, 900, .7, k + 3), .6); mix(x, thump(190, .08, k), 1, .26); return finish(x, .55, .002, .08); }),
  signal: () => { const x = tape(1.2); mix(x, glass(74), .6); mix(x, glass(81), .6, .14); return finish(x, .6, .001, .2); },
  gate: () => { const x = tape(3.4); mix(x, thump(58, .3, 2), 1); mix(x, creak(2.2, 14, 40, 7), .7, .15); mix(x, shape(filter(noise(2.8, 9), 'low', 240, .7), t => Math.min(1, t / .5) * Math.min(1, (2.8 - t) / .8)), .7, .1); mix(x, thump(74, .3, 5), 1, 2.4); for (const [i, n] of ['D4', 'A4', 'D5'].entries()) mix(x, note('santouri', n, 1), .3, 2.4 + i * .12); return finish(x, .9, .002, .4); }
};
export const LOUD = { ...FLOOR.LOUD, ...of(COAST_LOUD, shared), tick: .4, rub: .6, pencil: .6, tarp: .8, lamps: 1, unlock: .8, shelf: .7, signal: .7, gate: 1.2 };
export const AIR = { echo: .26, beds: [{ name: 'wind', loud: .7 }] };

/* Thin air: the tune of the country (land/theme.js) at half its pace on glass, each note far from the next, over chords that hardly move. T is the tune, which stops before its end. In B
   the santouri looks elsewhere and comes back to the same E. So it never arrives here either. */
export const SCORE = piece({
  name: 'plateau', key: 'D', tempo: 66,
  parts: {
    T: { chords: chords({ slow: 2 }), tune: theme({ slow: 2 }),
      second: 'r:2 F#5:2 | r:4 | r:4 | r:2 G5:2 | r:2 F#5:2 | r:4 | r:4 | r:4 | r:2 G5:2 | r:2 D5:2 | r:2 E5:2 | r:2 C5:2 | r:4 | r:2 G5:2 | r:4 | r:2 G4:2' },
    B: { chords: 'Bm | G | D | Am | Bm | G | Am | C',
      tune: 'F#5:3 r:1 | D5:2 B4:2 | A4:3 r:1 | E5:3 r:1 | D5:3 r:1 | G5:2 D5:2 | E5:2 C5:2 | E5:3 r:1',
      second: 'D5:4 | B4:4 | F#4:4 | E4:4 | D5:4 | B4:4 | A4:4 | G4:4' }
  },
  form: 'T B',
  layers: {
    calm: { tune: 'santouri', bass: { play: 'bass slow', loud: .6 } },
    search: { loud: .4, drums: { play: 'clock', loud: .7 } },
    archive: { loud: .45, chords: 'guitar broken' }, lights: { loud: .5, second: 'santouri' },
    wall: { loud: .4, second: 'flute' }, gate: { loud: .5, chords: 'accordion rolling' }
  }
});

/* The sounds of the demo place: one of each thing that a sounds.js can bring (docs/sound.md). */
import { mix, notes, ring, takes, tape, thump } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';

export const EFFECTS = {
  /* A plate on the floor gives way under the pigeon: a dull knock and a spring somewhere below. */
  plate: () => takes(3, k => {
    const x = tape(.5);
    mix(x, thump(110 + 8 * k, .25, k));
    return mix(x, ring(.35, [[330 + 12 * k, .4, .25], [990, .12, .15]]), .5, .02);
  }),
  /* One note for each letter that was read: read-G4, read-Bb4, read-D5 */
  ...notes('read', 'marimba', ['G4', 'Bb4', 'D5'])
};
export const LOUD = { plate: .8 };

export const AIR = { echo: .5, beds: [{ name: 'machines', x: 6, z: -4, far: 3 }], now: [{ name: 'drip', every: [6, 14], gain: .4 }] };

export const SCORE = piece({
  key: 'Gm', tempo: 92,
  parts: {
    A: { chords: 'Gm | Cm | F | Gm', tune: 'G4:1 Bb4:1 D5:1.5 C5:.5 | Eb5:1.5 D5:.5 C5:2 | A4:1 C5:1 F5:1 Eb5:1 | D5:3 r:1' },
    B: { chords: 'Eb | Bb | Cm D7 | Gm', tune: 'G4:1.5 Bb4:.5 Eb5:2 | D5:1.5 C5:.5 Bb4:2 | C5:1 Eb5:1 D5:1 F#4:1 | G4:3 r:1' }
  },
  form: 'A A B A',
  layers: {
    calm: { tune: 'clarinet', chords: 'lute broken', bass: 'bass walk' },
    busy: { chords: 'accordion stabs', drums: 'folk' }
  }
});

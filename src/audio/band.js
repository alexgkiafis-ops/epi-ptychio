/* What there is to play with: the facts about every instrument, for whoever writes a piece (score.js) and whoever plays it (music.js).
   How each one is made is in instruments.js.
     low, high   the notes it can play. midi: 60 is middle C        hold    where it takes whole chords
     letgo       seconds a note takes to die after it is let go. Without it, the note is left to ring
     ring        a plucked note sounds this many seconds, unless something comes that it would clash with (score.js)
     wet         its share of the echo
     sit         drums: how loud next to the others of the set, in dB */
export const BAND = {
  /* The yard. Always there. */
  bouzouki: { low: 54, high: 84, hold: [57, 74], letgo: .11, ring: .45, wet: .2 },
  guitar: { low: 48, high: 72, hold: [50, 68], letgo: .05, ring: .6, wet: .1 },
  bass: { low: 29, high: 48, letgo: .05, wet: .05 },
  flute: { low: 63, high: 82, letgo: .05, wet: .3 },
  choir: { low: 51, high: 76, hold: [55, 74], letgo: .2, wet: .55 },
  cello: { low: 34, high: 60, hold: [40, 57], letgo: .05, wet: .35 },
  celesta: { low: 67, high: 89, hold: [72, 88], letgo: .3, ring: 1.2, wet: .6 },
  pad: { low: 46, high: 68, hold: [48, 67], letgo: .3, wet: .6 },
  timpani: { low: 35, high: 50, ring: 1.5, wet: .4 },
  doum: { sit: 0, wet: .1 }, tek: { sit: -5, wet: .12 }, shaker: { sit: -11, wet: .08 }, tick: { sit: -9, wet: .4 }, tock: { sit: -9, wet: .4 },
  crash: { sit: -4, wet: .3 }, swell: { sit: -5, wet: .3 },
  /* For the places. Made when a piece asks for them. The first six hold a note for as long as you like. */
  accordion: { low: 47, high: 84, hold: [55, 72], letgo: .05, wet: .2 },
  clarinet: { low: 51, high: 87, hold: [55, 74], letgo: .05, wet: .25 },
  brass: { low: 31, high: 79, hold: [53, 70], letgo: .07, wet: .35 },
  strings: { low: 35, high: 84, hold: [55, 74], letgo: .16, wet: .45 },
  organ: { low: 34, high: 82, hold: [53, 71], letgo: .07, wet: .5 },
  whistle: { low: 67, high: 91, letgo: .06, wet: .5 },
  lute: { low: 40, high: 76, hold: [50, 67], letgo: .09, ring: .6, wet: .14 },
  santouri: { low: 52, high: 82, hold: [60, 77], letgo: .3, ring: 1.2, wet: .3 },
  toypiano: { low: 62, high: 92, hold: [67, 84], letgo: .25, ring: .9, wet: .22 },
  marimba: { low: 47, high: 81, hold: [57, 74], letgo: .15, ring: .5, wet: .2 },
  bells: { low: 58, high: 80, hold: [60, 79], letgo: .5, ring: 2.5, wet: .55 },
  fuzz: { low: 26, high: 52, letgo: .04, wet: .05 },
  kick: { sit: 0, wet: .04 }, snare: { sit: -3, wet: .14 }, clap: { sit: -5, wet: .2 }, hat: { sit: -12, wet: .05 },
  tom: { sit: -1, wet: .2 }, wood: { sit: -7, wet: .25 }, tamb: { sit: -7, wet: .15 }
};
/** Made at the start, and kept. YARD: what is heard as soon as the game begins. FIRST: that, and then the change from one piece to another, the
    classroom, and the door of a course. */
export const YARD = ['bouzouki', 'guitar', 'bass', 'doum', 'tek', 'shaker', 'flute'];
export const FIRST = [...YARD, 'swell', 'crash', 'timpani', 'celesta', 'pad', 'tick', 'tock', 'cello', 'choir'];
/** A hand on the string: seconds a note takes to die when it is stopped (`fall` of a note), and not just let go. */
export const HAND = .08;
export const isDrum = i => 'sit' in BAND[i];

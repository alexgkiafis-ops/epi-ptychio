/* The country he is in when he sleeps: the hill and the village, and every region after them. From wherever one can get to, in every direction: does the ground end somewhere, does one look
   between two hills or through a floor, does anybody get out, and what does the heaviest view cost (around.mjs)? tools/play/gaps.mjs asks the same of the horizon, more slowly and more closely.
   What is not open to the players yet (src/game/places.js) is looked at too, from fewer points, and only warns. */
import { before } from '../../src/courses/k25/plain/play.js';
import { OPEN } from '../../src/game/places.js';
import { tour } from '../around.mjs';
import { IN } from '../play/escape.mjs';
import { COMING, inspect } from '../report.mjs';

/* As far as the story goes in each: every bar is up, the bridge is down and the train has come, so that one gets furthest, and sees most. gap: the village is seen from a hundred points, a plain from fewer. */
const HOW = {
  'k25/coast': { what: 'the hill and the village', fine: 'land', gap: 6, yaws: 12, pitches: [-.2, .1, .6], rim: [[70.4, 9.1, -2.7]], done: { seen: true, hill: 'told', met: true, pier: true, hands: 4, walked: 6, next: true, called: true, lamp: true, wish: true, told: true, bridge: true, sheet: true } },
  'k25/plain': { what: 'the plain', gap: 9, yaws: 12, corners: 34000, memory: 8.5, done: before('leave') }   /* memory: 7.6 MB of pictures while one plays, 8.3 only at its end, when all six drawings lie on the ground (27/12/2026). corners: in its north-west corner, looking over all of it: .95 times the yard on one core without a card (25/12/2026) */
};
/* Where one may be, and from where one begins to walk (play/escape.mjs), for those that have been measured */
const within = name => { const { rooms, dry, wade, from } = IN[name] ?? {}; return rooms ? { inside: { rooms, dry, wade }, from } : {}; };

await inspect(async (first, ok, server, chrome) => {
  await first.run('game.held = true');
  const places = [...OPEN.filter(name => name.includes('/') && name !== 'k25/hall'), ...COMING];
  await tour(places.map(name => ({ name, fine: 'rough', gap: 10, yaws: 8, pitches: [.1, .5], ...within(name), ...HOW[name] })), { ok, server, chrome });
}, { begin: false, width: 640, height: 360, memory: '3G' });

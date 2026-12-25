/* Friends who play with each other for minutes (test/kit/together.mjs): whatever they do, and however the line stutters, everybody looks right to everybody. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { WRONG, together } from './kit/together.mjs';

/* s a minute that something may look wrong, and of what is not named here nothing. Whoever turns round goes backwards for a moment, in his own game too. A line that stops for a second at a time cannot be hidden, but it may not last. */
const MAY = { usual: { slides: .35, spot: .15, back: .5, air: .03, ghost: .05, off: .2, hops: 3, glides: .03, glided: .05 }, bad: { slides: 1.1, spot: .3, back: .4, air: .15, ghost: .5, off: .25, hops: 25, glides: .06, glided: .05 } };
for (const [wire, players, games] of [['usual', 2, 8], ['usual', 3, 3], ['bad', 2, 8]]) test(`${players} who chase, push and knock each other over on a ${wire} line for ${games} minutes: nobody glides, nobody is thin air, and nobody goes through a wall`, () => {
  const r = together({ games, players, wire, seed: 4 }); assert.ok(r.knocks > games * 2, `${r.knocks} have been knocked over`); assert.ok(r.felt > r.knocks * (players > 2 ? .8 : .9), `${r.felt} of ${r.knocks} felt it`);
  for (const [k, w] of Object.entries(r.of)) assert.ok(w.secs / r.minutes <= (MAY[wire][k] ?? 0), `${WRONG[k]}: ${(w.secs / r.minutes).toFixed(2)} a minute, longest ${JSON.stringify(w.longest.slice(0, 3))}`);
});

/* «Από κανένα σημείο και καμία γωνία της κάμερας δεν φαίνεται άκρη του κόσμου.»
   The three places of the department: the yard, the classroom and the amphitheatre. Stands wherever one can get to, looks everywhere, and searches the picture for sky where there should be
   ground, for walls seen from behind and for gaps in the sky itself; then what the heaviest view costs. All of that is in around.mjs. The village and what comes after it: land.mjs.
   The classroom was rebuilt on 24/12/2026: one comes in where the place itself says, and what lies on the desks is no wall. */
import { inspect } from '../report.mjs';
import { tour } from '../around.mjs';

await inspect(async (first, ok, server, chrome) => {
  await first.run('game.held = true');   /* it only holds the door, and draws nothing meanwhile */
  await tour([
    { name: 'yard', what: 'the yard', inside: 'outside', gap: 1.4 },
    { name: 'k25', what: 'the classroom', inside: { x: [-5.5, 5.5], y: [-.01, 2], z: [-4.5, 5.5] }, doors: 'the door', gap: .9, closed: true, lens: [[-5.5, 5.5, 0, 3.2, -4.5, 4.5], [-.95, .95, 0, 2.4, 4.4, 5.5]] },
    /* As full as it gets: the exam, with everybody there. Whoever steps into the lower door is taken away by the place itself. Benches and walls are one picture there, and whoever looks up from
       between two rows sees the undersides of the benches. */
    { name: 'k25/hall', what: 'the amphitheatre', how: { with: { exam: true } }, inside: { x: [-12, 11], y: [-.01, 4.6], z: [-9, 12.7] }, doors: 'the two doors', taken: [{ x: -11.6, z: -6, w: 1, d: 1.5 }], gap: 1.8, closed: true, walls: false,
      lens: [[-11, 11, 0, 5.6, -9, 11.65], [-10.2, -8.7, 2.5, 4.8, 11.6, 12], [-11.35, -10.9, 0, 2.3, -6.75, -5.25]] }
  ], { ok, server, chrome });
}, { begin: false, width: 640, height: 360, memory: '3G' });

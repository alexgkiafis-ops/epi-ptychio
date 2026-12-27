/* The one who counts the buckets, and the one who has been round more times than his father can count.
   orchard offers the bell and the three places on the bench above the cistern.
   The child rides on the outside seat and takes a long dive off the flume before swimming back. */
import { ink, pixel } from '../../../engine/ink.js';
import { fades } from '../../../engine/batch.js';
import { person } from '../../../people/people.js';
import { BANK, BOARD, DECK, LEVEL, RATE, TAU, WHEEL, flume, here, mix } from '../land/far/mill.js';
import { WATERMAN, LITTLE } from './lines.js';

export const BENCH = { x: 94, y: LEVEL, z: -7.5, yaw: -Math.PI / 2 };
export const BELL = { x: 90.5, y: LEVEL, z: -11.9 };
export const FATHER = { x: BANK[0], y: 1.15, z: BANK[1], yaw: -2.22 };

function round(q) {
  const pos = (u, y, v, yaw, pose = 'idle', lean = 0, ride = false) => {
    const [x, z] = here(u, v);
    return { x, y, z, yaw: WHEEL.yaw + yaw, pose, lean, ride };
  };
  const t = (q.a - .63 + TAU) % TAU / RATE, tip = (Math.PI + .045 - .63) / RATE;
  if (t < tip) return pos(q.u + .92, q.y, .35, -.7, t < 2 ? 'wave' : 'cheer', 0, true);
  if (t < tip + .56) {
    const k = (t - tip) / .56;
    return pos(mix(1.43, 4.1, k), mix(23, flume(4.1), k) + 1.8 * k * (1 - k), mix(.35, -4.4, k), 2.6, 'cheer', k * .5, true);
  }
  if (t < 10) { const u = mix(4.1, 7.6, (t - tip - .56) / (10 - tip - .56)); return pos(u, flume(u), -4.4, Math.PI / 2, 'cheer', 0, true); }
  /* Allow time for the dive, easing into the water. At thirty frames a
     second his last step used to span almost a metre. */
  const water = 12.8;
  if (t < water) {
    const k = (t - 10) / (water - 10);
    return pos(7.6 + 4 * k, mix(flume(7.6), .1, k * k * (2 - k)) + 6 * k * (1 - k), -4.4 - 4.7 * k, 2.5, 'cheer', 2 * k, true);
  }
  if (t < 17.4) {
    const k = (t - water) / (17.4 - water);
    return pos(mix(11.6, BOARD + .92, k), mix(.1 + .11 * Math.sin(24 * k), 1.15, Math.max(0, 5 * k - 4)), mix(-9.1, 19, k), -.6, 'idle', 1 - k ** 5);
  }
  if (t < 20.5) {
    const v = 19 - 17.4 * (t - 17.4) / 3.1;
    return pos(BOARD + .92, Math.min(DECK, 1.15 + (19 - v) * .32), v, Math.PI);
  }
  const k = (t - 20.5) / .4;
  return pos(BOARD + .92 - .13 * k, DECK + 2.3 * k * (1 - k) + .11 * k, 1.6 - 1.25 * k, Math.PI, 'cheer', 0, true);
}

export function family(game, room) {
  const waterman = game.actor({ ...FATHER, id: 'waterman', name: 'Νερουλάς', voice: { like: 'guard', pitch: .86 },
    model: person({ species: 'fish', build: 'broad', top: ['vest', '#395689', '#ebaf49'], bottom: 'trousers', extras: ['cap'], hat: '#c9492f' }) });
  /* His entire course is aboard, even when he dives. Leave his circle off the narrow moving floor. */
  const little = game.actor({ x: -20, y: 1.15, z: 6, id: 'little', name: 'Ο μικρός του', voice: { like: 'mouse', pitch: 1.23 }, world: { solids: [], floor: 0 }, shadow: false,
    model: person({ species: 'fish', build: 'short', top: ['tee', '#f34a25'], bottom: ['shorts', '#305298'], extras: ['cap'], hat: '#ffcb36' }) });
  /* Across the pond their dark silhouettes are what one sees first. Fade the ink over
     the same distance as the figures, or the father's blue vest blends into the bank. */
  for (const { model } of [little, waterman]) {
    const m = model.line.material;
    model.line.material = ink({ line: m.uniforms.line.value, gone: 100 }); m.dispose();
    fades(model.root, 1, 1.65);
  }
  let speaking = null;
  function talk(a, lines) {
    let i = 0;
    return a.spot({ reach: 2.55, when: () => Math.abs(a.y - game.hero.y) < 1.75,
      do: () => game.scene('talk', async s => { speaking = a; try { await s.say(a, lines[i++ % lines.length]); } finally { speaking = null; } }, { free: true }) });
  }
  let diving = false;
  return { waterman, little, get speaking() { return speaking; }, spots: [talk(waterman, WATERMAN), talk(little, LITTLE)], update(t) {
    const q = round(room.ride.buckets[0]);
    if (diving && q.y < .92) room.splash(q);
    diving = q.y > 1 && q.lean > 1;
    little.aboard(q); little.pose(q.pose);
    waterman.pose(t % 13 < 3 ? 'wipe' : t % 2.8 < 1.4 ? 'point' : 'think');
    const eye = game.view.camera.position;
    for (const a of [waterman, little]) {
      const d = Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) / pixel.reach;
      a.model.root.visible = d < 100;
      a.model.line.visible = a.model.root.visible;
    }
  } };
}

export function orchard(game, room) {
  const title = 'Στη στέρνα', h = game.hero, when = () => h.y >= LEVEL - .25;
  const places = [0, -1, 1].map(by => ({ ...BENCH, x: BENCH.x + .2 * Math.sin(BENCH.yaw), y: LEVEL + .48, z: BENCH.z + by })), open = () => game.free ? game.free(places) : places[0];
  return [{ ...BELL, id: 'bell', title: 'Καμπάνα', verb: 'Χτύπα', reach: 2.35, when, do() { room.ring(); game.sound('race', BELL); } },
    { ...BENCH, places, id: 'bench', title, verb: 'Κάθισε', reach: 1.8, when: () => when() && !!open(), do() {
      const edge = open(); if (!edge) return;
      const walking = () => game.input?.ahead || game.input?.right;
      let ready = !walking();
      function lost() { h.freeze(false); h.act(null); game.frame(null); }
      function rise() { game.board(null); lost(); h.place(edge.x - .86, edge.z, edge.yaw, LEVEL); }
      h.act('seat', Infinity); h.freeze('calm'); game.frame({ yaw: edge.yaw, pitch: .18, reach: 3.8 });
      game.board({ spot: { id: 'up', ...edge, title, verb: 'Σήκω', do: rise }, lost, reads: true, bench: { ...BENCH, length: 2.6 },
        tick() { if (!walking()) ready = true; else if (ready) { rise(); return null; } return edge; } });
    } }];
}

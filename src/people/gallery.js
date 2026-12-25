/* Everybody in src/people/cast.js lined up as for a school photograph, with their names over their heads: a place like any other
   (docs/engine.md), for looking at them and for trying things on them. Use one, and it says its line and takes its next pose, his own too.
   The smallest of them keeps walking round the others, so that walking, turning and being walked into can be seen too.
   In front of them Γιαγιά sits once more, on a bench, at her knitting as on the kerb of the yard: use her, and it gets its next stripe.
   Only for us, while we work: ?place=gallery (src/game/dev.js). */
import * as THREE from 'three';
import { batch, flat } from '../engine/batch.js';
import { fill, texture } from '../engine/paint.js';
import { box } from '../engine/physics.js';
import { block } from '../engine/shapes.js';
import { centred, paint } from '../world/kit.js';
import { CAST, role } from './cast.js';
import { NAMES } from './poses.js';

const W = 14, NORTH = -6, SOUTH = 7, ROWS = [-3.4, -.4], STEP = { z: -1.9, h: .6 }, WALKER = 'mouse', SEAT = .45;

export function createPlace(game) {
  const scene = new THREE.Scene(), b = batch(([, ny]) => { const k = .8 + .2 * ny; return [k, k * .98, k * .92]; });
  scene.background = new THREE.Color('#ffc42b');
  scene.add(new THREE.AmbientLight('#fff0d0', .42 * Math.PI));
  const sun = new THREE.DirectionalLight('#ffffff', .64 * Math.PI);
  sun.position.set(-.45, 1, 1.05);
  scene.add(sun);

  const tile = paint(32, 32, ['#dcc394', '#cdb383', '#e6d0a4', '#b89c6c'], (g, w, h) => {
    fill(g, w, h, '#dcc394', '#dcc394'); g.fillStyle = '#cdb383'; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16);
    g.fillStyle = '#b89c6c'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(16, 0, 1, h); g.fillRect(0, 16, w, 1);
  }, { grain: 10 });
  const sign = paint(128, 24, ['#32554e', '#1f3a36', '#f6f1e4', '#e9b93a'], (g, w, h) => { fill(g, w, h, '#32554e', '#1f3a36'); g.fillStyle = '#e9b93a'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); },
    { grain: 5, after: g => centred(g, 'ΦΩΤΟΓΡΑΦΙΑ ΤΜΗΜΑΤΟΣ', 64, 7, '#f6f1e4') });
  const wall = paint(32, 32, ['#e7d0a9', '#d8bf96', '#c5a87a'], (g, w, h) => { fill(g, w, h, '#e7d0a9', '#e7d0a9', '#d8bf96'); g.fillStyle = '#c5a87a'; g.fillRect(0, h - 5, w, 5); }, { grain: 8 });
  const stone = flat(texture(wall));
  b.add(block(-W, W, -.2, 0, NORTH, SOUTH, { size: 2, skip: 'xXyzZ' }), flat(texture(tile)));
  b.add(block(-W, W, 0, 4.4, NORTH - .4, NORTH, { size: 4.4, skip: 'yzxX' }), stone, { line: true });
  b.add(block(-4, 4, 2.9, 4.2, NORTH, NORTH + .08, { size: 0, skip: 'yYzxX' }), flat(texture(sign, { repeat: false })), { line: true });
  /* the back row stands on a step, as in every such photograph */
  b.add(block(-W + .2, W - .2, 0, STEP.h, NORTH, STEP.z, { size: 2, skip: 'yzxX' }), stone, { line: true });
  for (const x of [-W, W]) b.add(block(x - .2, x + .2, 0, 1, NORTH, SOUTH, { size: 2, skip: 'yzZ' }), stone, { line: true });
  b.add(block(-W, W, 0, 1, SOUTH, SOUTH + .4, { size: 2, skip: 'yxX' }), stone, { line: true });
  scene.add(b.build());

  const world = { solids: [box(-W - 2, W + 2, NORTH - 2, NORTH, 0, 4), box(-W - 2, W + 2, SOUTH, SOUTH + 2, 0, 4), box(-W - 2, -W + .2, NORTH, SOUTH, 0, 4), box(W - .2, W + 2, NORTH, SOUTH, 0, 4), box(-W, W, NORTH, STEP.z, 0, STEP.h, { cam: false })], surface: () => 'tile' };

  /* Two rows, the tall ones at the back, each with room for its own width. */
  const ids = Object.keys(CAST).filter(id => id !== WALKER), people = ids.map(id => ({ id, ...role(id) })).sort((p, q) => q.model.tall - p.model.tall);
  const lines = [people.filter((_, i) => i % 2 === 0), people.filter((_, i) => i % 2 === 1)], spots = [], actors = {}, b2 = batch(([, ny]) => { const k = .8 + .2 * ny; return [k, k * .98, k * .92]; });
  let rows = 3;
  lines.forEach((row, k) => {
    /* the tallest in the middle, the others out to both sides */
    const order = []; row.forEach((p, i) => i % 2 ? order.unshift(p) : order.push(p));
    const wide = order.reduce((sum, p) => sum + p.model.r * 2 + .75, 0), y = k ? 0 : STEP.h;
    let x = -wide / 2;
    for (const p of order) {
      x += p.model.r + .375;
      const a = actors[p.id] = game.actor({ id: p.id, name: p.name, voice: p.voice, model: p.model, x: x + (k ? .5 : 0), z: ROWS[k], y, yaw: 0, give: .3 });
      x += p.model.r + .375;
      a.look('hero');
      game.label({ text: p.id, at: o => { o.x = a.x; o.y = a.y + a.tall * 1.12 + .22; o.z = a.z; return o; }, look: 'plain', far: 16 });
      let turn = 0;
      spots.push(a.spot({ do() {
        const names = p.model.poses ?? NAMES, name = names[++turn % names.length];
        a.pose(name); a.seat(name === 'sit' && turn % 2 ? SEAT : null);
        game.say({ who: a, text: `${CAST[p.id].line} (${name})` });
      } }));
    }
  });

  /* In front of them, Γιαγιά once more: on a bench, at her knitting, as she sits in the yard and on the train. */
  b2.add(block(-7.4, -6, 0, SEAT - .02, 2.9, 3.52, { size: 2, skip: 'y' }), stone, { line: true });
  scene.add(b2.build());
  const knitter = actors.knitter = game.actor({ ...role('granny'), id: 'knitter', x: -6.7, z: 3.3, yaw: .3, give: 0 });
  knitter.pose('knit'); knitter.seat(SEAT); knitter.model.work(3);
  spots.push(knitter.spot({ do() { knitter.model.work(++rows % 6); game.say({ who: knitter, text: `Το πλεκτό έχει ${rows % 6} λωρίδες.` }); } }));

  /* The one that fits in a hand: round and round, for ever. */
  const small = actors[WALKER] = game.actor({ ...role(WALKER), x: -3, z: 2.2, yaw: Math.PI / 2 }), ROUND = [[3, 2.2], [3.2, -1.2], [-3.2, -1.2], [-3, 2.2]];
  game.label({ text: WALKER, at: o => { o.x = small.x; o.y = small.y + small.tall + .3; o.z = small.z; return o; }, look: 'plain', far: 16 });
  spots.push(small.spot({ reach: 1.2, do() { game.say({ who: small, text: CAST[WALKER].line }); } }));
  spots.push({ id: 'out', x: 0, z: SOUTH - .2, w: 4, reach: 1.6, verb: 'Φύγε', title: 'Αυλή', do: () => game.travel('yard') });
  let on = false, lap = 0;
  async function round() {
    while (on) {
      const [x, z] = ROUND[lap++ % ROUND.length];
      if (!await small.walk(x, z, { run: true })) await new Promise(r => setTimeout(r, 800));
    }
  }

  return {
    scene, world, spots, actors, mood: 'inside', lightAt: () => 1,
    spawn: { x: 0, z: 5, yaw: Math.PI, look: Math.PI },
    start() { if (!on) { on = true; round(); } },
    stop() { on = false; },
    update() {}
  };
}

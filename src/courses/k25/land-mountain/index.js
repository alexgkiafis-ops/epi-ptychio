/* An empty place to try what stands on the ground of the Βουνό, only for us: ?place=k25/land-mountain. The board of the crane (land/slab.js) with a lever and with something of the yard of
   the department beside it for size, and the stack machines (land/stacker.js, land/pile.js) in floors.js.
   The board goes through its three steps as in docs/script-mountain.md: he writes, pulls the lever, the crane is at one line after the other, and the next step comes. Nobody judges here, that is
   mountain/check.js. window.slab, window.stack and window.mountLog have them, for the tools, and window.step(n, { now }) goes to a step: 0 the pairs, 1 the middle, 2 the two pieces. The words are those of the
   script: they are here only so that one sees how much room they take. */
import * as THREE from 'three';
import { person } from '../../../people/people.js';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block, pose } from '../../../engine/shapes.js';
import { furniture } from '../../../world/desks.js';
import { createSlab } from '../land/slab.js';
import { bar } from '../land/tools.js';

const line = (left, body, open = false) => ({ left, body: body === null ? null : body === 'ε' ? [] : [...body], open });
/** The board at the beginning of each step, when everything before it was right. The two lines of Y, and their c, come once something is written for S. */
export const STEPS = [
  { letters: ['a', 'b', 'S', 'ε'], lines: [line('S', null, true), line('S', null, true)] },
  { letters: ['a', 'b', 'd', 'S', 'D', 'ε'], lines: [line('S', 'aSb'), line('S', 'ε', true), line('D', null, true), line('D', null, true)] },
  { letters: ['a', 'b', 'S', 'X', 'Y', 'ε'], lines: [line('S', null, true), line('X', 'aXb'), line('X', 'D'), line('D', 'dD'), line('D', 'ε')] }
], LATE = { letters: ['a', 'b', 'c', 'S', 'X', 'Y', 'ε'], lines: [line('Y', null, true), line('Y', null, true)] };

const G = (text, want, why) => ({ text, want, why }), KNOWS = 'Να ξέρει ο γερανός τι να κάνει όπου βλέπει S.', pull = why => G('Τράβα τον μοχλό του γερανού', 'Να δούμε τι χτίζει με αυτούς τους κανόνες.', why);
/** What is asked at each step (docs/script-mountain.md): for the first line that is his, for any other, and when nothing is left to write. */
const ASK = [
  [G('Γράψε τι έμπαινε κάθε φορά στη θέση του S', KNOWS, 'Έτσι δεν χρειάζεται ούτε να μετράει ούτε να ρωτάει τον πύργο.'), G('Γράψε και το τέλος: το S φεύγει, και μπαίνει το ε, δηλαδή τίποτα', KNOWS, 'Αλλιώς ο γερανός δεν σταματάει ποτέ.'),
    pull('Αν είναι σωστοί, κατεβάζει και τον Σταύρο.')],
  [G('Άλλαξε το τέλος: στη θέση του S μπαίνει τώρα το D', 'Να κλείσει το κενό με ίσιες πέτρες.', 'Αν το S απλώς φύγει, η μέση μένει άδεια.'), G('Γράψε τι μπαίνει στη θέση του D', 'Όσες d χωράνε: μία, δύο, πολλές, ή και καμία.', 'Το d είναι πέτρα και μένει. Το D είναι πινακίδα, και στο τέλος φεύγει.'),
    pull('Αν κλείσει το κενό, το πρώτο άνοιγμα είναι έτοιμο.')],
  [G('Γράψε από ποια δύο κομμάτια γίνεται το S', 'Να χτίσει ο γερανός και τις δύο καμάρες, τη μία μετά την άλλη.', 'Μόλις σταθεί και η δεύτερη, περνάμε απέναντι.'), G('Γράψε τι μπαίνει στη θέση του Y', 'Από την κολόνα ως απέναντι: όσες b, τόσες c.', 'Κι αυτή η καμάρα θέλει τόσες πέτρες από εδώ όσες κι από εκεί.'),
    pull('Αν σταθούν και οι δύο καμάρες, περνάμε απέναντι.')]
];

const LEVER = { x: 30.6, z: -10.4 };

export async function createPlace(game) {
  const scene = new THREE.Scene(), b = batch(), log = [], solids = [];
  scene.background = new THREE.Color('#c79be0');
  const plain = flat(), put = (s, tint, line = false) => b.add(s, plain, { tint, line });
  put(block(-70, 70, -.2, 0, -50, 50, { size: 0, skip: 'xXyzZ' }), '#d9bcae');
  /* where the bridge will be (the measures are those of the place: x 29 is our edge, 17.75 the pier): two feet of an arch, and between them the opening */
  const gap = { x: 23.4, z: 0 };
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) put(bar(gap.x + s * (5 - i * 1.25) - .62, gap.x + s * (5 - i * 1.25) + .62, 0, .4 + .4 * i, -1.7, 1.7), s > 0 ? '#f2decd' : '#e8b3a2', true);
  /* for size: a desk and a chair out of the yard, somebody who is 1.66 m tall, and a post with a mark at every metre */
  const F = furniture(), chair = pose(39.4, 0, -9.6, Math.PI);
  for (const [piece, at] of [[F.desk, pose(39.4, 0, -10.2, Math.PI)], [F.chair, chair]]) { b.add(piece.wood, F.material, { at, line: true }); b.add(piece.legs, F.material, { at }); }
  for (let i = 0; i < 5; i++) put(bar(38.3, 38.42, i, i + 1, -8.3, -8.18), i % 2 ? '#fff6e0' : '#3a3f63');
  put(bar(LEVER.x - .12, LEVER.x + .12, 0, .5, LEVER.z - .12, LEVER.z + .12), '#8a5a24', true); put(bar(LEVER.x - .04, LEVER.x + .04, .5, 1.25, LEVER.z - .04, LEVER.z + .04), '#e0a336', true);
  scene.add(b.build());
  game.actor({ name: 'Δέσπω', voice: 'thought', model: person({ species: 'goat', build: ['broad', { tall: 1.66, round: .62, head: .28 }], fur: '#eadfca', top: ['apron', '#7c64a6', '#f3e8da'], shoes: ['boots', '#4a3a30'] }), x: 37.6, z: -10.6, yaw: -2.6, give: .1 });

  const slab = createSlab(game, STEPS[0], { id: 'crane', x: 34, z: -8, face: Math.PI, beside: gap, on: {
    write(e) { log.push(['write', e]); if (now === 2 && e.line === 0 && slab.lines.length === 5) slab.set({ ...LATE, lines: [...slab.lines, ...LATE.lines] }); },
    panel() { log.push(['panel']); game.panel(slab.panel()); aim(); }
  } });
  scene.add(slab.group); solids.push(...slab.solids);
  let now = 0, framed = '';
  function aim() { const v = slab.writing !== null || slab.busy || slab.locked ? `${innerWidth} ${innerHeight}` : ''; if (v === framed) return; framed = v; game.frame(v ? slab.view(innerWidth, innerHeight) : null, .7); }
  async function step(n, o = {}) {
    now = n;
    if (n === 2) await slab.rename('S', 'X', { ...o });
    /* what he has written stays as it is, only what is new comes. After the last step it begins anew */
    const have = n ? slab.lines : [], next = STEPS[n], keep = l => { const i = have.findIndex(h => h.left === l.left); return i < 0 ? l : { ...l, body: have.splice(i, 1)[0].body }; };
    await slab.set({ ...next, lines: next.lines.map(keep) }, o);
    if (n === 1) slab.hint(1);   /* this one is written anew */
  }
  let asked = '';
  /** The goal, as the flow of the place sets it: for the line he is at, or the one that is next. */
  function ask() {
    const i = slab.writing ?? slab.next(), { text, want, why } = ASK[now][i === null ? 2 : i === slab.lines.findIndex(l => l.open) ? 0 : 1];
    if (text !== asked) game.goal(asked = text, { want, why, at: () => { const i = slab.next(); return slab.writing !== null ? null : i === null ? { ...LEVER, y: 1.7 } : slab.where(i); } });
  }
  async function lever() {
    if (slab.missing) return void slab.write();
    slab.lock();
    await game.scene('crane', async s => { for (const i of slab.lines.keys()) { slab.shine(i); await s.wait(.8); } slab.shine(null); await step((now + 1) % 3); slab.lock(false); }, { free: true });
  }

  let stack = {};
  try { stack = (await import('./floors.js')).createFloors(game, scene, log); } catch (e) { console.warn(String(e?.stack ?? e)); }
  const floors = Object.values(stack);
  Object.assign(globalThis, { slab, stack, step, mountLog: log });
  return {
    scene, spots: [...slab.spots, { id: 'lever', ...LEVER, reach: 1.4, verb: 'Τράβα', title: 'Τον μοχλό του γερανού', when: () => !slab.busy && slab.writing === null, do() { lever(); } }, ...floors.flatMap(f => f.spots ?? [])],
    mood: 'silence', sounds: new URL('../mountain/sounds.js', import.meta.url), spawn: { x: 33.6, z: -15, yaw: 0 },
    world: { solids: [box(-70, 70, -52, -50, 0, 5), box(-70, 70, 50, 52, 0, 5), box(-72, -70, -50, 50, 0, 5), box(70, 72, -50, 50, 0, 5), box(LEVER.x - .25, LEVER.x + .25, LEVER.z - .25, LEVER.z + .25, 0, 1.3), ...solids, ...floors.flatMap(f => f.solids ?? [])], surface: () => 'stone' },
    stop() { slab.stop(); game.panel(null); game.frame(null); },
    update(dt, time, who) { slab.update(dt, time, who); aim(); if (!slab.busy) ask(); for (const f of floors) f.update(dt, time, who); }
  };
}

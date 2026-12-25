/* Only for the hand of the deck, never committed: the land of the Mountain without its flow, to look at deck.js, with the two drawings and the people of the flow. ?place=k25/land-deck */
import { createMany } from '../land/many.js';
import { createStacker } from '../land/stacker.js';
import { role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { SEATS } from '../class/seats.js';
import { CARGO, LADDER, lamps, settle } from '../mountain/play.js';
import { createRoom } from '../mountain/room.js';
export async function createPlace(game) {
  const room = createRoom(game), heard = [], P = room.points, F = room.floors, scene = room.scene;
  room.heard = (what, at) => heard.push([what, at]);
  const lay = (m, f) => ({ ...settle(m, f), r: f.r }), C = createStacker(game, lay(CARGO, F.cargo), { y: F.cargo.y, pile: F.cargo.pile, post: F.cargo.post }), D = createMany(game, lay(LADDER, F.stairs), { y: F.stairs.y, post: F.stairs.post });
  for (const m of [C, D]) { scene.add(m.group); room.world.solids.push(...m.solids); } room.world.grid = null;
  const student = SEATS.find(s => s.id === 'free').look, bear = { species: 'bear', build: ['broad', { tall: 1.84, round: .8 }], fur: '#8f6540', alt: '#e2c39a', top: ['uniform', '#35557e', '#f2b530'], bottom: ['trousers', '#2f3a52'], shoes: ['boots', '#2a2430'], extras: ['cap'] };
  const WHO = { granny: game.actor({ ...role('granny'), ...P.granny.deck, give: .2 }), mitsos: game.actor({ id: 'mitsos', name: 'Μήτσος', voice: 'door', model: person(bear), x: P.mitsos.foot.x, z: P.mitsos.foot.z + .3, y: 24, yaw: P.mitsos.yaw, give: .1 }), eleftheria: game.actor({ id: 'eleftheria', name: 'Ελευθερία', voice: 'crow', model: person(student), x: P.bench.x + .8, z: P.bench.z, y: 24, yaw: P.bench.yaw, give: .1 }) };
  const sets = w => { let on = new Set(['q0']); for (const l of w) { const n = new Set(); for (const [q, r, p] of LADDER.moves) if (r === l && on.has(q)) n.add(p); on = n; } return [...on]; };
  const show = (w, works = true) => { room.rope.put(w); C.put(w); D.lamps(sets(w)); for (const [k, v] of Object.entries(lamps(w, works))) room.lamp(k, v); };
  const LAP = .42, sit = (a, p, y) => { a.aboard({ x: p.x, y: y - LAP, z: p.z, yaw: p.yaw, ground: y - LAP }); a.seat(LAP); a.pose('sit'); };
  let sat = false; const seats = () => { if (!sat) { sat = true; sit(WHO.mitsos, P.mitsos, P.mitsos.y); sit(WHO.eleftheria, { ...P.bench, x: P.bench.x, z: P.bench.z }, P.bench.y + .47); } };
  const book = on => room.book?.('which', on);
  Object.assign(globalThis, { room, heard, C, D, WHO, show, P, sit, book });
  return { scene, world: room.world, lightAt: room.lightAt, mood: 'silence', spots: [], spawn: { ...P.stand, look: Math.PI, pitch: .1 }, update(dt, time, who) { seats(); room.update(dt, time, who); C.update(dt, time, who); D.update(dt, time, who); } };
}

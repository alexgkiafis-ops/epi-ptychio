/* An empty place to try the standing machines of land/, only for us: ?place=k25/stands. The punch, a small tape with a crank, a large one on a round wall,
   the bench of D, the bench of the landing with the board of two columns behind it, two levers. window.stands has them, window.standLog what they tell. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { row } from '../../../ui/pieces.js';
import { createBench } from '../land/bench.js';
import { createLever } from '../land/lever.js';
import { createPunch } from '../land/punch.js';
import { createReel } from '../land/reel.js';
import { createTwin } from '../land/twin.js';
import { A, B, D, FISHER, MIRROR, tryFisher, tryMirror } from '../tower/play.js';

export function createPlace(game) {
  const scene = new THREE.Scene(), b = batch(), log = [], told = names => Object.fromEntries(names.map(k => [k, (...a) => { log.push([k, ...a]); dirty = true; }]));
  let dirty = true;
  scene.background = new THREE.Color('#3b3f7d');
  b.add(block(-40, 40, -.2, 0, -40, 40, { size: 0, skip: 'xXyzZ' }), flat(), { tint: '#6f6a8c' });
  scene.add(b.build());
  const slots = o => [...Array.isArray(o.fixed) ? o.fixed.map((t, i) => ({ id: `f${i}`, fixed: t })) : [], ...o.slots.map(s => ({ id: s.id, head: Array.isArray(o.fixed) ? undefined : s.label }))];
  const punch = createPunch(game, { id: 'punch', at: { x: 0, y: 0, z: -8 }, machine: A, name: 'Α', on: told(['press', 'again']) });
  const send = createLever(game, { id: 'send', at: { x: 2.2, y: 0, z: -7.8 }, title: 'Μοχλός', when: () => punch.done, do: () => punch.send({ to: { x: 3.4, y: 3, z: -8.3 } }) });
  const small = createReel(game, { id: 'small', at: { x: 12, y: 0, z: -8 }, cells: 12, crank: true, on: told(['step', 'halt']) }).load({ machine: A, word: 'aa', name: '⟨⟨Α⟩⟩', input: 'aa' });
  const big = createReel(game, { id: 'big', at: { x: -16, y: 0, z: -14 }, cells: 36, bend: 7.5, stand: false, up: 1.9, lit: 8, on: {} }).load({ machine: B, word: 'aa', name: '⟨⟨Β⟩⟩', after: 412 });
  const d = createBench(game, { id: 'd', at: { x: 0, y: 0, z: 4 }, face: Math.PI, title: D.title, slots: [{ id: 'ask', head: 'Πρώτα', fixed: D.fixed }, ...slots({ slots: D.slots })], plates: D.plates, on: told(['take', 'lay', 'drop', 'clear']) });
  const two = createBench(game, { id: 'two', at: { x: 14, y: 0, z: 4 }, face: Math.PI / 2, title: FISHER.title, slots: slots(FISHER), plates: FISHER.plates, room: 4, on: told(['take', 'lay', 'drop', 'clear']) });
  const twin = createTwin(game, { at: { x: 11.2, y: 0, z: 4 }, face: Math.PI / 2, left: { head: 'Αν η M σταματάει με τη w', ribbon: A, name: '⟨⟨Α⟩⟩', note: 'w = aa' }, right: { head: 'Αν η M δεν σταματάει με τη w', ribbon: B, name: '⟨⟨Β⟩⟩', note: 'w = aa' }, words: FISHER.words, question: FISHER.asks });
  let who = 'fisher';
  const trial = createLever(game, { id: 'trial', at: { x: 14, y: 0, z: 8 }, face: Math.PI / 2, words: 'ΔΟΚΙΜΗ', title: 'Μοχλός της δοκιμής', refuse: () => two.missing.length > 0, async do() {
    const r = who === 'fisher' ? tryFisher(two.read().last) : tryMirror(two.read());
    two.lock(); await twin.show({ left: r.left.words, right: r.right.words }, { left: r.left.yes, right: r.right.yes }); two.lock(false); if (!r.ok) two.blame(two.slots().at(-1));
  } });
  const all = { punch, send, small, big, d, two, twin, trial };
  for (const o of Object.values(all)) scene.add(o.group);
  globalThis.stands = { ...all, mirror() { who = 'mirror'; two.load({ slots: slots(MIRROR), plates: MIRROR.plates, title: MIRROR.title }); twin.set({ words: MIRROR.words, question: MIRROR.asks }); } }; globalThis.standLog = log;
  big.run(1);
  const spots = [];
  return {
    scene, spots, mood: 'silence', spawn: { x: 0, z: -4, yaw: Math.PI },
    world: { solids: [box(-42, 42, -42, -40, 0, 5), box(-42, 42, 40, 42, 0, 5), box(-42, -40, -40, 40, 0, 5), box(40, 42, -40, 40, 0, 5), ...Object.values(all).flatMap(o => o.solids)], surface: () => 'stone' },
    stop() { d.drop(); two.drop(); },
    update(dt, time, who) {
      spots.splice(0, spots.length, ...Object.values(all).flatMap(o => o.spots ?? []));
      for (const o of Object.values(all)) o.update(dt, time, who);
      const close = [d, two].find(o => o.held) ?? [d, two].find(o => Math.hypot(who.x - o.where('title').x, who.z - o.where('title').z) < 4), tape = Math.hypot(who.x - 12, who.z + 8) < 5, now = close ? `${close === d}${close.near()}` : tape ? 'tape' : '';
      if (dirty || now !== was) { dirty = false; was = now; game.panel(close ? close.panel() : tape ? row(small.strip) : null); }
    }
  };
}
let was = null;

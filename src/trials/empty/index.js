/* The stand-in: a sign, and a button that switches a lamp. It uses everything that a test is given (../index.js) once, and is there to be copied and thrown away. */
import * as THREE from 'three';
import { batch, flat } from '../../engine/batch.js';
import { circle } from '../../engine/physics.js';
import { block } from '../../engine/shapes.js';

const SAYS = { sign: 'Άδεια δοκιμή', on: 'Άναψε. Αυτό ήταν όλο.', off: 'Έσβησε.', verb: 'Πάτα', title: 'Κουμπί', goal: 'Πάτα το κουμπί στη μέση' };
const SIGN = { x: -4, z: 5.4 }, BUTTON = { x: 0, z: 0 }, BESIDE = { x: 2, z: .6 };

export async function createTrial({ game, group, at, maker, rest }) {
  const b = batch(([, ny]) => { const v = .8 + .2 * ny; return [v, v, v]; }), plain = flat();
  b.add(block(SIGN.x - 1.3, SIGN.x + 1.3, .8, 1.6, SIGN.z - .06, SIGN.z, { size: 0 }), plain, { tint: '#32554e', line: true });
  b.add(block(SIGN.x - .06, SIGN.x + .06, 0, .8, SIGN.z - .06, SIGN.z, { size: 0 }), plain, { tint: '#4a4038', line: true });
  b.add(block(-.25, .25, 0, .9, -.25, .25, { size: 0 }), plain, { tint: '#4a4058', line: true });
  group.add(b.build());
  await rest();
  game.writing({ on: group, at: { x: SIGN.x, y: 1.2, z: SIGN.z + .01 }, face: 0, w: 2.6, h: .8, ground: '#32554e', text: SAYS.sign });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.3, .16, .3), new THREE.MeshBasicMaterial()); lamp.position.set(0, .98, 0); group.add(lamp);

  let lit = false, pressed = 0;
  const show = () => lamp.material.color.set(lit ? '#ffc42b' : '#6a2a22'), p = at(BUTTON.x, BUTTON.z), s = at(SIGN.x, SIGN.z); show();
  /* He is on his way when the first press comes: from so far off nobody would know who talks, so then it is a thought of the pigeon. */
  return {
    solids: [circle(p.x, p.z, .3, 0, 1, { cam: false }), circle(s.x, s.z, .15, 0, 1.6, { cam: false })],
    spots: [{ id: 'empty-button', ...p, reach: 1.4, verb: SAYS.verb, title: SAYS.title, do() { lit = !lit; pressed++; show(); game.sound('plate', p); game.say({ who: Math.hypot(maker.x - p.x, maker.z - p.z) < 8 ? maker : null, text: lit ? SAYS.on : SAYS.off }); } }],
    enter() { const m = at(BESIDE.x, BESIDE.z); maker.walk(m.x, m.z, { run: true }); maker.look('hero'); },
    goal: () => pressed ? null : { text: SAYS.goal, at: { ...p, y: 1.4 } },
    begun: () => pressed > 0,
    restart() { lit = false; pressed = 0; show(); }
  };
}

/* Γιαγιά: the player's grandmother, who built the machines of the country before the Omniscient came. In the yard she sits on the kerb of the
   bed with the big trees, where an old lady would sit: in the shade, at the height of your eyes, knitting the scarf that is done when
   the game is. Her basket of wool stands on one side of her and the player's bag on the other, until she hands it over. Where she
   sits is GRANNY in layout.js, and there she is solid. She is the same model as everywhere else: role('granny') of src/people/cast.js,
   on a seat, with her knitting out (pose 'knit'), so here too she blinks, looks at you over her glasses and moves her beak.
     addSeat(b)       what never moves, into the yard's batch: her cushion, the basket, the wool
     createGranny()   { root, name, voice, at, seat, talk(yes), here(yes), has(yes), offer(yes), give(to, done), giving, busy, rows(n), update(dt, time, who) }
       talk: her beak moves   here: she sits there, or only her wool is there
       has: is the bag still beside her?   offer: she holds it out, until told otherwise or until it is taken
       give: it goes to `to` ({ x, y, z }, may be walking), and then done()   busy: her wings are not free to knit
       rows: the scarf has that many stripes, 0 to 5, one for each region that is done (docs/world.md)
       at: her head, for what is said and shown over her. x, y, z, yaw, tall: as an actor has them, for whoever films her */
import * as THREE from 'three';
import { POSES } from '../config.js';
import { flat } from '../engine/batch.js';
import { rig } from '../engine/rig.js';
import { fill } from '../engine/paint.js';
import { loft, pose } from '../engine/shapes.js';
import { cast } from '../people/cast.js';
import { pouch } from '../player/bag.js';
import { GRANNY, KERB, unseat } from './layout.js';
import { crate, pack, paint, pipe } from './kit.js';

const CUSHION = .08, EDGE = .1, HAND = .5;   /* EDGE: she sits this far forward of the middle of her cushion, her feet over the kerb. HAND: seconds to reach */
/** Where she sits: the top of her cushion on the kerb. And where the player's bag waits, standing on the same kerb. */
const SEAT = { x: GRANNY.x, y: KERB + CUSHION, z: GRANNY.z }, YAW = GRANNY.yaw, REST = new THREE.Vector3(GRANNY.bag.x, KERB + .15, GRANNY.bag.z);

/* ---------- Her corner of the kerb ---------- */

export function addSeat(b) {
  const P = {}, wicker = ['#7a4f24', '#a9753a', '#d2a15a'];
  P.cushion = paint(24, 8, ['#a82a45', '#d8465e', '#ffd24a'], (g, w, h) => { fill(g, w, h, '#d8465e', '#a82a45'); g.fillStyle = '#ffd24a'; for (let x = 1; x < w; x += 6) g.fillRect(x, 3, 2, 2); }, { grain: 8 });
  P.basket = paint(24, 12, wicker, (g, w, h) => { fill(g, w, h, wicker[2], wicker[1], wicker[0]); g.fillStyle = wicker[0]; for (let y = 2; y < h; y += 4) for (let x = (y % 8 ? 0 : 3); x < w; x += 6) g.fillRect(x, y, 3, 1.4); g.fillRect(0, 0, w, 1.6); }, { grain: 8 });
  /* The same two colours as what she knits: ochre for a, blue for b. And one of cream, for the stitches. */
  const ball = (name, dark, mid, light) => { P[name] = paint(12, 12, [dark, mid, light], (g, w, h) => { fill(g, w, h, light, mid, dark); g.strokeStyle = dark; g.lineWidth = 1; for (let i = -h; i < w; i += 4) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, { grain: 6 }); };
  ball('ochre', '#a8641c', '#e0a030', '#f4c860'); ball('blue', '#3d7fa6', '#6fb4d8', '#a8d8ee'); ball('cream', '#c9ab74', '#f1e2bd', '#fff2cf');
  const { map, at } = pack(P, 64), material = flat(map), put = (s, o) => b.add(s, material, { line: true, ...o });
  material.name = 'granny seat';
  const wear = (s, [u0, v0, u1, v1]) => ({ ...s, uv: s.uv.map((v, i) => i % 2 ? v0 + (v1 - v0) * v : u0 + (u1 - u0) * v) });
  put(crate(-.3, .3, 0, CUSHION, -.24, .24, { all: at.cushion }), { at: pose(SEAT.x, KERB, SEAT.z, YAW) });
  /* A ball of wool is the size of a fist: three rings and no outline of its own, so that all of them cost less than the lantern did. */
  const { x, z } = GRANNY.wool, wool = loft([[-.085, .035], [0, .092], [.085, .035]], 5);
  put(wear(loft([[0, .15], [.17, .2], [.2, .21]], 6), at.basket), { at: pose(x, KERB, z, YAW) });
  put(wear(wool, at.ochre), { at: pose(x - .05, KERB + .2, z + .04, .4), line: false });
  put(wear(wool, at.blue), { at: pose(x + .08, KERB + .19, z - .05, 1.9, 1, .5), line: false });
  /* One has rolled out, as far as its thread lets it. */
  put(wear(wool, at.cream), { at: pose(x - .26, KERB + .085, z + .16, .8, 1, 1.2), line: false });
}

/* ---------- Herself ---------- */

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function createGranny() {
  const model = cast('granny'), B = model.measures, j = model.joints, feet = { x: SEAT.x + Math.sin(YAW) * EDGE, z: SEAT.z + Math.cos(YAW) * EDGE };
  model.root.position.set(feet.x, 0, feet.z); model.root.rotation.y = YAW;
  const eye = SEAT.y + B.rx * .36 + B.headY + B.S * .6, at = { x: feet.x, y: eye, z: feet.z };

  /* The player's bag beside her: the same as the one on the pigeon, standing on the kerb with its strap fallen over it. */
  const strap = pipe([[-.27, .12, 0, .022], [-.2, .26, .05, .022], [0, .3, .1, .022], [.2, .26, .05, .022], [.27, .12, 0, .022]], 4, [0, 0, 1, 1]);
  const bag = rig({ bag: [null, 0, 0, 0] }, [...pouch().map(([s, picture]) => ['bag', s, picture]), ['bag', strap, pouch()[1][1]]], { line: .02, tall: 1 });
  bag.root.scale.setScalar(.72);

  const root = new THREE.Group(); root.name = 'granny'; root.add(model.root, bag.root);
  const hand = new THREE.Vector3();
  let talking = false, reach = 0, offering = false, hold = 0, clock = 1, n = 0, began = 0, was = 'knit', giving = null;
  const busy = () => reach > 0 || hold > .02 || !!giving;
  function strike(time, who) {
    /* She looks at whoever is near or is spoken to, and now and then up from her rows. */
    const dx = who.x - feet.x, dz = who.z - feet.z, far = Math.hypot(dx, dz), off = turn(YAW, Math.atan2(dx, dz)), pause = n++ % 96 > 80;
    const see = (talking || busy() || far < 3.4 || pause && far < 9) && Math.abs(off) < 2, name = busy() ? 'give' : 'knit';
    if (name !== was) { was = name; began = time; }
    model.strike(name, name === 'give' ? time - began : time, { seat: SEAT.y, talk: talking, look: see ? [off, Math.atan2((who.y ?? 0) + 1.36 - eye, Math.max(.4, far))] : null });
  }
  return {
    root, name: 'Γιαγιά', voice: 'peristera', at, seat: SEAT, x: feet.x, y: 0, z: feet.z, yaw: YAW, tall: eye / .82,
    talk(yes) { talking = !!yes; },
    here(yes) { root.visible = !!yes; if (!yes) unseat(); },
    has(yes) { bag.root.visible = !!yes; if (yes) giving = null; },
    offer(yes) { offering = !!yes; },
    give(to, done) { if (!bag.root.visible || giving) return; reach = HAND; offering = false; giving = { from: bag.root.position.clone(), to, done, t: 0 }; },
    rows(k) { model.work(k); },
    get giving() { return !!giving; }, get busy() { return busy(); },
    update(dt, time, who) {
      if (!root.visible) return;
      reach -= dt; hold += ((offering ? 1 : 0) - hold) * (1 - Math.exp(-dt * 9)); if (hold < .01) hold = 0;
      clock += dt * POSES;
      if (clock >= 1) { clock %= 1; strike(time, who); }
      if (giving) {
        /* Up from the kerb in a small arc and over to whoever it is for, wherever he has got to meanwhile. */
        const f = giving, u = Math.min(1, (f.t += dt) / HAND), e = u * u * (3 - 2 * u), y = f.to.y + .78;
        bag.root.position.set(f.from.x + (f.to.x - f.from.x) * e, f.from.y + (y - f.from.y) * e + .35 * 4 * u * (1 - u), f.from.z + (f.to.z - f.from.z) * e);
        bag.root.rotation.set(0, YAW + .35 + e * 1.2, 0);
        if (u >= 1) { giving = null; bag.root.visible = false; f.done?.(); }
      } else if (bag.root.visible) {
        /* Held out, it hangs by its strap from her left hand. */
        if (hold) { model.root.updateMatrixWorld(true); hand.setFromMatrixPosition(j.propL.matrixWorld); hand.y -= .2; }
        bag.root.position.lerpVectors(REST, hand, hold); bag.root.position.y += .02 * hold * Math.sin(time * 3);
        bag.root.rotation.set(-.12 * (1 - hold), YAW + .35 * (1 - hold), 0);
      }
    }
  };
}

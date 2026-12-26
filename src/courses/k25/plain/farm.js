/* Who works in the fields of the Κάμπος, west of the road (FIELD of land/far/folk.js): four who mow, each along an edge of the standing wheat with the wheat on his right, and a boy who
   carries the sheaves to where they stand. Whoever is seen answers (docs/standards.md): each stops, turns and says his line (PEOPLE of lines.js).

     createFarm({ game, room, speaks }) → { who: { reaper, ewe, uncle, elder, lad }: actors, asked(id): he is spoken to, update(dt, he), probe }
       speaks()   who has the word now, an id or null
       he         where the player is, in the metres of the plain, also while he only looks over from the village (game/next.js, «beside»)
     HANDS        id → { name, voice, look, rest }: who they are. rest: where he looks while he gets his breath, degrees, 0 south and 90 east

   FAR AND NEAR  From far a small figure stands for each (room.field). Within NEAR metres of the player or of the lens he is there himself, where the figure stood: a mower where his row begins,
                 the boy where the figure had come to. Beyond FAR it is the figure again: for a mower when he is back where it stands or out of the picture, for the boy at once, since his
                 figure goes on from where he is. Who is not there is not asked for a pose either.
   A MOWER       mows his row as fast as his own stroke takes him on (gait.speed.mow, people.js), so no foot skates, stands up at its end, walks back with the scythe on his shoulder, wipes
                 his brow where he began, and again. Whoever stands where his blade goes makes him wait.
   THE BOY       takes a sheaf from where they lie, carries it over, stands it up against the others, and goes for the next, with a breath after every second one. When none lies there any
                 more he rests, and as soon as nobody sees the two heaps all is as it was. */
import { outfit } from '../../../engine/paint.js';
import { steps } from '../../../engine/steps.js';
import { LINED } from '../../../engine/rig.js';
import { pixel } from '../../../engine/ink.js';
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { person } from '../../../people/people.js';

const NEAR = 46, FAR = 52, GONE = 80, QUIET = 2.5, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* The boy's heaps: so far from the end of his way a sheaf lies or stands, and how far from it he stops. STOOP: seconds until his hands are at the ground, and until he is up again (poses.js). */
const LIE = { first: .95, apart: .46, stop: .5 }, STOOK = { middle: .62, round: .27, lean: .3 }, STOOP = { down: .62, up: 1.5 }, STANDS = 2;

export const HANDS = {
  reaper: { name: 'Θεριστής', voice: { like: 'door', pitch: 1.1, rough: .2 }, rest: 115,
    look: { species: 'dog', build: 'thin', top: ['shirt', '#e8d6b0'], bottom: ['trousers', '#6a5a4a'], shoes: ['boots', '#5a3a22'], extras: ['straw', 'scythe'], hat2: '#8a4a2a', face: { lids: .35 } } },
  ewe: { name: 'Θερίστρια', voice: { like: 'sheep', pitch: 1.15 }, rest: 150,
    look: { species: 'sheep', build: 'round', top: ['apron', '#b8506e', '#f1ede2'], bottom: ['skirt', '#5a4a7a'], shoes: ['boots', '#5a3a22'], extras: ['straw', 'scythe'], hat2: '#b8506e', face: { lids: .2 } } },
  uncle: { name: 'Μπάρμπας', voice: { like: 'dog', pitch: .85 }, rest: 60,
    look: { species: 'bulldog', build: 'broad', top: ['vest', '#6a7a4a', '#e8d6b0'], bottom: ['trousers', '#5a4a3a'], shoes: ['boots', '#5a3a22'], extras: ['straw', 'scythe'], hat: '#d9b45a', hat2: '#3a4a6a', face: { lids: .4, frown: .2 } } },
  elder: { name: 'Παππούς', voice: 'turtle', rest: 100,
    look: { species: 'tortoise', build: ['short', { tall: 1.3, round: .85 }], top: ['shirt', '#d8c8a0'], bottom: ['trousers', '#4a4038'], shoes: ['boots', '#5a3a22'], extras: ['straw', 'scythe'], hat: '#c9a85a', hat2: '#4a4038', marks: ['bags'], face: { lids: .5 }, style: { mow: 2.25, bounce: .4, swing: .5 } } },
  lad: { name: 'Μικρός', voice: { like: 'mouse', pitch: .9 }, rest: 180,
    look: { species: 'rabbit', ears: 'flop', build: 'short', fur: '#c9a57a', alt: '#f3e6d0', top: ['shirt', '#9db8c9'], bottom: ['shorts', '#7a5a3a'], shoes: 'bare', extras: ['straw'], hat2: '#3a7a5a', marks: ['freckles'], face: { lids: .05 }, style: { bounce: 1.4 } } }
};

export function createFarm(options, rest) { return steps(farm(options), rest); }
function* farm({ game, room, speaks }) {
  let h = game.hero; const F = room.field, who = {}, hands = [], near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
  const lens = () => game.view?.camera;
  /** Is somebody who stands there in the picture? */
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
  function seen(p) { const c = lens(); if (!c) return false; v3.set(p.x, (p.y ?? 1) + .8, p.z).applyMatrix4(m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); return v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.25; }

  for (const hand of F.hands) {
    const { look, rest, ...o } = HANDS[hand.id], a = game.actor({ id: hand.id, ...o, model: yield* outfit(() => person(look)), x: hand.x, z: hand.z, yaw: hand.yaw, y: hand.y, give: .1 }), update = a.update;
    const w = { id: hand.id, a, hand, here: false, heard: 9, rest: rest * RAD, dx: Math.sin(hand.yaw), dz: Math.cos(hand.yaw) };
    a.update = (dt, time, to) => { if (w.here) update?.(dt, time, to); };   /* who is not there does nothing, and costs nothing */
    if (a.model?.root) a.model.root.visible = false;
    w.job = hand.act === 'walk' ? carrier(w) : mower(w);
    who[hand.id] = a; hands.push(w); yield;
  }

  /* ---------- With a scythe ---------- */
  function mower(w) {
    const { a, hand, dx, dz } = w, speed = a.model.gait.speed.mow, deck = { x: hand.x, y: hand.y, z: hand.z, yaw: hand.yaw }, end = { x: hand.x + dx * hand.long, z: hand.z + dz * hand.long };
    /* as far as his blade goes, and the player is as wide as he is */
    const swath = a.model.tool ? a.model.tool.long * 1.1 + a.model.tool.far + .45 : 2;
    let state = 'rest', t = 0, s = 0;
    const along = () => clamp((a.x - hand.x) * dx + (a.z - hand.z) * dz, 0, hand.long), inWay = () => { const x = h.x - a.x, z = h.z - a.z; return Math.hypot(x, z) < swath && x * dx + z * dz > -.3 && Math.abs((h.y ?? a.y) - a.y) < 1.5; };
    const mow = () => { s = along(); deck.x = hand.x + dx * s; deck.z = hand.z + dz * s; deck.y = a.y; a.aboard(deck); a.pose('mow'); a.look(null); state = 'mow'; };
    const stand = (next, secs, pose = 'idle') => { if (state === 'mow') a.aboard(null); a.pose(pose); state = next; t = secs; };
    const home = () => { state = 'back'; a.pose('idle'); a.walk(hand.x, hand.z, { yaw: w.rest }).then(() => { if (state === 'back') stand('rest', 5.2, 'wipe'); }); };
    return {
      get state() { return state; }, get atHome() { return near(a, hand, .7); },
      begin() { a.place(hand.x, hand.z, hand.yaw, hand.y); s = 0; state = 'rest'; mow(); },
      end() { if (state === 'mow') a.aboard(null); a.place(hand.x, hand.z, hand.yaw, hand.y); a.pose('idle'); a.look(null); state = 'rest'; },
      asked() { if (a.walking) a.walk(a.x, a.z); stand('attend', 0); },
      update(dt) {
        if (state === 'mow') {
          if (inWay()) { stand('wait', .8); a.look('hero'); return; }
          s += speed * dt; deck.x = hand.x + dx * s; deck.z = hand.z + dz * s;
          if (s >= hand.long) stand('up', 1.1);
        } else if (state === 'up') { if ((t -= dt) < 0) home(); }
        else if (state === 'rest') { if ((t -= dt) < 0) { a.face(end.x, end.z); state = 'turn'; } }
        else if (state === 'turn') { if (Math.abs(turn(a.yaw, hand.yaw)) < .08 && !a.walking) mow(); }
        else if (state === 'wait') { t = inWay() ? .8 : t - dt; if (t < 0) { a.look(null); a.face(a.x + dx, a.z + dz); state = 'turn'; } }
        /* he has said it, and whoever asked has had time to go: back to where he left his row, and on */
        else if (state === 'attend' && w.heard > QUIET && !a.walking) { const on = along(), x = hand.x + dx * on, z = hand.z + dz * on; if (near(a, { x, z }, .12)) { a.face(a.x + dx, a.z + dz); state = 'turn'; } else { state = 'again'; a.walk(x, z, { yaw: hand.yaw }).then(() => { if (state === 'again') state = 'turn'; }); } }
      }
    };
  }

  /* ---------- With the sheaves ---------- */
  function carrier(w) {
    const { a, hand, dx, dz } = w, L = hand.long, N = F.sheaves.n, at = d => ({ x: hand.x + dx * d, z: hand.z + dz * d }), back = hand.yaw + Math.PI, token = new THREE.Object3D();
    /* where each lies before he has taken it, and where it stands afterwards: against the others, round their middle, the far ones first */
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4(), inHands = new THREE.Matrix4().makeTranslation(.5, .01, .05).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
    const lies = i => { const d = -LIE.first - Math.max(0, i - STANDS) * LIE.apart, c = at(d), skew = (i * 37 % 7 - 3) * .05; e.set(Math.PI / 2, hand.yaw + Math.PI / 2 + skew, 0, 'YXZ'); q.setFromEuler(e); p.set(0, -.5, 0).applyQuaternion(q); return { p: new THREE.Vector3(c.x + dz * (i % 2 ? .07 : -.05) + p.x, hand.y + .17, c.z - dx * (i % 2 ? .07 : -.05) + p.z), q: q.clone(), d }; };
    const stands = i => { const c = at(L + STOOK.middle), g = hand.yaw + [0, 1.05, -1.05, 2.1, -2.1, Math.PI][i], x = Math.sin(g), z = Math.cos(g); e.set(-STOOK.lean * z, 0, STOOK.lean * x, 'XYZ'); return { p: new THREE.Vector3(c.x + x * STOOK.round, hand.y, c.z + z * STOOK.round), q: new THREE.Quaternion().setFromEuler(e).multiply(q.setFromAxisAngle(p.set(0, 1, 0), i * 1.9)) }; };
    const sheaves = Array.from({ length: N }, (_, i) => ({ i, lies: lies(i), stands: stands(i), where: '', p: new THREE.Vector3(), q: new THREE.Quaternion(), since: 9, still: false }));
    const put = (s, where) => { s.where = where; s.since = 0; s.still = false; }, set = (s, where) => { const to = s[where]; s.where = where; s.p.copy(to.p); s.q.copy(to.q); s.since = 9; s.still = false; };
    const reset = () => { sheaves.forEach((s, i) => set(s, i < STANDS ? 'stands' : 'lies')); trips = 0; }, next = () => sheaves.find(s => s.where === 'lies'), held = () => sheaves.find(s => s.where === 'hands');
    let state = 'rest', t = 0, trips = 0, load = null;
    /* fetch: to the next one that lies there. bring: to where they stand */
    function go(leg) {
      state = leg; a.pose('idle');
      const s = leg === 'fetch' ? next() : null, to = leg === 'fetch' ? at(s.lies.d + LIE.stop) : at(L), yaw = leg === 'fetch' ? back : hand.yaw;
      a.walk(to.x, to.z, { yaw }).then(ok => { if (state !== leg) return; if (!ok && !near(a, to, .5)) { state = 'breath'; t = 1.5; return; }   /* something is in his way: he tries again in a moment */
        load = s; a.pose('stoop'); state = leg === 'fetch' ? 'lift' : 'lay'; t = 0; });
    }
    const onward = () => { if (held()) go('bring'); else if (next()) go('fetch'); else { state = 'done'; t = 0; a.pose('wipe'); } };
    return {
      get state() { return state; }, get atHome() { return true; }, sheaves,
      begin() {
        const far = F.walker(), c = at(far.at);
        if (!sheaves[0].where || !next() && !held()) reset();
        if (!far.back && !held()) { const s = next(); set(s, 'lies'); s.where = 'hands'; s.since = 9; a.carry(token); }
        a.place(c.x, c.z, far.back ? back : hand.yaw, hand.y);
        if (held()) { a.model.strike('idle', 0, { carry: true }); a.model.root.updateMatrixWorld(true); }   /* his hands are under it from the first picture on */
        onward();
      },
      end() {
        const s = held(); F.from(clamp((a.x - hand.x) * dx + (a.z - hand.z) * dz, 0, L), !s);
        if (s) { set(s, 'lies'); a.carry(null); } if (a.walking) a.walk(a.x, a.z);
        a.pose('idle'); state = 'rest';
      },
      asked() { if (state === 'fetch' || state === 'bring') { a.walk(a.x, a.z); state = 'attend'; a.pose('idle'); } else if (state === 'done' || state === 'breath') { state = 'attend'; a.pose('idle'); } else w.later = true; },
      update(dt) {
        if (state === 'lift' || state === 'lay') {
          const before = t; t += dt;
          if (before < STOOP.down && t >= STOOP.down) { if (state === 'lift') { put(load, 'hands'); a.carry(token); } else { const s = held(); if (s) { put(s, 'stands'); a.carry(null); } } }
          if (t >= STOOP.up) { if (state === 'lay') trips++; a.pose('idle'); if (w.later) { w.later = false; state = 'attend'; } else if (state === 'lay' && trips % 2 === 0 && next()) { state = 'breath'; t = 4.6; a.pose('wipe'); a.face(a.x + Math.sin(w.rest), a.z + Math.cos(w.rest)); } else onward(); }
        } else if (state === 'breath') { if ((t -= dt) < 0) onward(); }
        else if (state === 'attend') { if (w.heard > QUIET && !a.walking) onward(); }
        /* nothing lies there any more: as soon as nobody sees either heap, it is as it was */
        else if (state === 'done') { t += dt; if (t > 6 && !seen(at(-LIE.first - 1)) && !seen(at(L + STOOK.middle))) { reset(); onward(); } }
        /* each sheaf to where it belongs: in his hands as they are now, or to its place in a few frames */
        for (const s of sheaves) {
          if (s.still) continue;
          s.since += dt;
          if (s.where === 'hands') { m.multiplyMatrices(a.model.hold.matrixWorld, inHands).decompose(p, q, one); if (s.since > .3) { s.p.copy(p); s.q.copy(q); } else { const k = 1 - Math.exp(-dt * 16); s.p.lerp(p, k); s.q.slerp(q, k); } }
          else { const to = s[s.where], k = 1 - Math.exp(-dt * 12); s.p.lerp(to.p, k); s.q.slerp(to.q, k); if (s.since > .7) { s.p.copy(to.p); s.q.copy(to.q); s.still = true; } }
          F.sheaves.put(s.i, m.compose(s.p, s.q, one.set(1, 1, 1)));
        }
      }
    };
  }

  return {
    who, hands,
    /** He is spoken to: whatever he does, he stops and listens. */
    asked(id) { const w = hands.find(o => o.id === id); if (!w?.here) return; w.heard = 0; w.job.asked(); },
    update(dt, he = game.hero) {
      h = he; const talks = speaks(), eye = lens()?.position;
      /* Five workers beside one another change a whole row of the picture if their
         small figures take over while each is still a dozen dots tall. */
      const scale = detail.reach * Math.max(1, .123 / (NEAR * pixel.value));
      for (const w of hands) {
        const { a } = w, to = w.here ? a : w.hand, d = Math.min(Math.hypot(to.x - h.x, to.z - h.z), eye ? Math.hypot(to.x - eye.x, to.z - eye.z) : Infinity);
        w.heard = talks === w.id ? 0 : w.heard + dt;
        if (!w.here && d < NEAR * scale) { w.here = true; a.model.root.visible = true; F.real(w.id, true); w.job.begin(); }
        else if (w.here && d > FAR * scale && talks !== w.id && (w.job.atHome || d > GONE * scale || !seen(a))) { w.job.end(); w.here = false; a.model.root.visible = false; a.place(a.x, a.z, a.yaw, a.y); F.real(w.id, false); }
        if (!w.here) continue;
        a.distant = detail.reach > 1 && d > FAR;
        a.model.root.visible = !a.distant || !eye || !room.hides?.(a, a.tall + .4);
        w.job.update(dt);
        if (eye) a.model.line.visible = near(a, eye, LINED * detail.reach);
      }
    },
    probe: { hands }
  };
}

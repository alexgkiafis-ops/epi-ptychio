/* One grip. Along the rail the feet drive the wheels. Across it they pull the vehicle out of its hooks.
   A tap supplies a destination for the very same walk, so a thumb can reach past the end of a long train. */
import * as THREE from 'three';
import { route } from '../../people/steer.js';
import { LANE, RAIL, centre, clamp, lift, put, seat, stop, stopped, width, wordOf } from './line.js';
import { arc, ease } from './station.js';
import { blockX, blockZ, rim, wood } from './wood.js';
import { CALL, HAND, TASK } from './words.js';

export function grip(s) {
  const { group, game, at, yard, sound, call, pos } = s, { hero } = game;
  const marks = [rim(group,false),rim(group,true),rim(group,false,true),rim(group,true,true)];
  const b = wood();
  b.bar(0,0,.53,.065,.01,.88,'#285998');
  for (const sign of [-1,1]) b.bar(.127 * sign,0,.855,.065,.01,.39,'#285998',sign * -.78);
  const hint = b.build(group); hint.visible = false;
  let hand, flight, outside, whole, reply, age, lifted, short, knocks, pushing, taking, outcome, step, intent, wall, path, rolling, braced = 0, lean = 0;
  const carried = () => hand && !hand.rail, close = () => Math.abs(pos().z - RAIL) <= 1.46;
  const distance = v => Math.hypot(pos().x - centre(v),pos().z - v.z);
  const nearest = () => yard.nearest();
  const wanted = () => seat(yard.all,hand,pos().x - .36);
  function show() {
    for (const g of marks) g.visible = false;
    const v = outside || hand || nearest();
    if (!v || flight || step === 'won') return;
    const [x,z] = !carried() ? [v.x,v.z] : close() ? [wanted(),RAIL] : patch();
    const hook = carried() && z === RAIL && yard.all.some(o => o.rail && Math.abs(Math.abs(o.x - x) - .8) < .001);
    const m = marks[Number(v.kind === 'π') + 2 * Number(!!hook)];
    m.visible = true; m.position.set(x + .36,z === RAIL ? .104 : .034,z);
  }
  function release() {
    if (braced) { hero.freeze(false); braced = 0; }
    if (hand) hand.car.rotation.x = 0;
    hand = taking = intent = path = null; lean = 0; hero.speed = 1; hero.jumps = true; sound('back');
  }
  function carry(v) {
    if (yard.busy() || v.out && yard.recall([v])) { taking = v; return; }
    if (v.rail) sound('clank');
    taking = null; lifted = true; hint.visible = false; short = null;
    lift(v); hand = v; hero.jumps = false; hero.speed = .69;
    /* The wings turn with the bird. Lift the toy in world space before it follows that turn. */
    const arms = new THREE.Group(), car = v.car;
    car.rotation.set(0,0,0); car.position.set(0,0,0); arms.add(car);
    hero.carry(arms,{ arms:true, weight:.82, back:-.12 });
    group.add(car); car.position.set(centre(v),0,v.z); v.flying = true;
    const dest = new THREE.Vector3(), q = new THREE.Quaternion(), from = car.position.clone();
    flight = { t:0, run(k) {
      arms.getWorldPosition(dest); group.worldToLocal(dest); arms.getWorldQuaternion(q);
      car.position.lerpVectors(from,dest,ease((k - .28) / .72)); car.position.y += 1.5 * Math.sin(Math.PI * k);
      car.quaternion.identity().slerp(q,ease(k));
      if (k >= 1) { arms.add(car); car.position.set(0,0,0); car.rotation.set(0,0,0); v.flying = false; }
    } };
  }
  /** A dropped piece must leave room for the pigeon and for every later train. Search round his feet if the way ahead is occupied. */
  function patch() {
    const { x,z } = pos();
    for (let r = .94; r < 8; r += .34) for (let i = 0; i < 16; i++) {
      const a = hero.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 8, u = x + r * Math.sin(a), w = z + r * Math.cos(a);
      if (Math.abs(u) > 5.94 || w > 5.96 || w < -2.05 || w > blockZ - .72 && u > blockX(0) - .72 && u < blockX(2) + .72) continue;
      if (!yard.all.some(o => o !== hand && Math.abs(centre(o) - u) < .82 && Math.abs(o.z - w) < .82)) return [u - .36,w];
    }
    return [wanted(),RAIL];
  }
  function land(rail, now = false) {
    const v = hand, car = v.car, [x,z] = rail ? [wanted(),RAIL] : patch();
    if (rail && !now && Math.abs(pos().x - x - .36) < .72 && Math.abs(pos().z - RAIL) < .71) {
      intent = { x:pos().x,z:LANE + .1,place:true }; return;
    }
    group.attach(car); hero.carry(null); put(v,x,z); v.flying = true;
    const fly = arc(group,car,new THREE.Vector3(centre(v),rail ? 0 : -.058,z),2.14);
    release();
    flight = { t:0, run(k) {
      fly(k);
      if (k >= 1) { v.flying = false; if (rail && yard.row(v).length > 1) sound('couple'); }
    } };
    if (now) finish();
  }
  function finish() { flight?.run(1); flight = null; }
  function around(x,v) {
    /* A finger on the far side mustn't send him straight through the other pieces. */
    const way = route(game.place.world,hero,at(x,LANE),.34,{ h:1.65 });
    if (way.whole) path = { v,points:way.points,time:0 };
    else sound('tock');
  }
  function take(v,end = false) {
    if (flight || hand || !v || distance(v) > 1.35 || step === 'won') return sound('tock');
    if (!v.rail) return carry(v);
    if (!end && (pos().z < RAIL + .5 || hero.y > .2)) {
      /* From the platform or the roof, get round to the same side as a player who came from the entrance. */
      around(centre(v),v); return;
    }
    hand = v; rolling = false; lean = 0; hero.speed = .45; hero.jumps = false; sound('lift');
    const p = at(centre(v),RAIL); hero.face(p.x,p.z);
  }
  function use() { if (flight) return sound('tock'); if (!hand) take(nearest()); else if (carried()) land(close()); else release(); }
  function roll(v, dx) {
    const row = yard.row(v);
    if (yard.busy() || !(dx < 0 && stopped(row)) && yard.recall(row)) return 0;
    /* Once the hooks are within a finger of each other the last bit pulls itself in. */
    const end = dx < 0 ? row[0] : row.at(-1);
    const gap = Math.min(...yard.all.filter(o => o.rail && !row.includes(o) && (o.x-end.x)*dx > 0).map(o => Math.abs(o.x-end.x) - .8));
    if (gap < Math.abs(dx) + .24) dx = Math.sign(dx) * (gap + .001);
    const { moved, hit } = yard.move(v,dx);
    if (moved) { call(''); short = moved < 0 && !hit ? { v,t:0 } : null; }
    if (hit && pushing !== hit) {
      yard.knock(hit);
      if (hit !== 'hook') {
        /* The motor already has the pose and the grunt of pushing against a wall. Even a quick tap gets one heave. */
        if (hand) { braced = Math.sign(dx); hero.freeze(); }
        else sound('strain');
        if (hit === 'corner' && wordOf(row).includes('πκ') && ++knocks % 3 === 0) reply = CALL.wide;
      }
    }
    pushing = hit;
    if (hit && hit !== 'hook') intent = null;
    return moved;
  }
  function drive(m, w, dt) {
    const { x,z } = pos(), stop = { ...w, x:0,z:0,jump:false };
    if (w.x || w.z || w.jump) intent = path = null;
    if (path) {
      const p = path.points[0];
      if ((path.time += dt) > 8) { path = null; sound('tock'); return stop; }
      if (!p) { const v = path.v; path = null; if (v) take(v); else if (carried()) land(true); return stop; }
      const dx = p.x - hero.x, dz = p.z - hero.z, d = Math.hypot(dx,dz);
      if (d < (path.v ? .22 : .1)) { path.points.shift(); return stop; }
      return { ...stop,x:dx / d,z:dz / d };
    }
    if (flight || taking || step === 'won') return stop;
    if (intent) {
      const dx = intent.x - x, dz = intent.z - z, d = Math.hypot(dx,dz);
      if ((intent.time = (intent.time || 0) + dt) > 7) { sound('tock'); intent = null; return stop; }
      if (d < .1) {
        const { place } = intent; intent = null;
        if (place && carried() && close()) land(true);
        return stop;
      }
      w = { ...w,x:dx / d,z:dz / d };
    }
    if (braced) {
      if (w.x * braced > Math.abs(w.z) || !w.x && !w.z && m.strain < 0 && m.sinceStrain > 1) return { ...stop,x:braced };
      hero.freeze(false); braced = 0;
    }
    if (!w.x) pushing = null;
    if (!hand) {
      if (!m.body.grounded || m.body.y > .2 || w.jump) return w;
      const front = yard.all.find(v => v.rail && Math.abs(z - RAIL) < width(v) / 2 + .12 && Math.abs(w.x) > .6 && Math.abs(centre(v) - x - Math.sign(w.x) * .71) < .12);
      const side = yard.all.find(v => v.rail && Math.abs(x - centre(v)) < .47 && z > RAIL && z - RAIL < width(v) / 2 + .46 && w.z < 0);
      if (side && !wall) sound('tock'); wall = side;
      const along = step === 'wait' && w.x < -.6 && z > RAIL && z - RAIL < 1 && nearest();
      /* Walking into the bumper gives him the same grip as E. From the end, sidestep
         before lining up with the roof so that his body never cuts through a car. */
      const v = front || step === 'wait' && (side || along);
      lean = v ? lean + dt : 0;
      if (lean >= .14) { take(v,!!front); return stop; }
      return w;
    }
    if (carried()) return w;
    /* The first sideways step takes up the slack. A diagonal push keeps him in the lane. */
    if (w.z > Math.abs(w.x) * 1.17) {
      const away = Math.max(0,z - LANE);
      if ((step === 'wait' || step === 'first') && z - RAIL > .9) { release(); return w; }
      hand.car.rotation.x = ease((away - .3) / .4) * .22;
      if (away >= .7 && !yard.busy()) { carry(hand); return stop; }
      return { ...stop,z:away > .7 ? 0 : 1 };
    }
    hand.car.rotation.x = 0;
    const cross = clamp((LANE - z) * 6,-1,1), offset = centre(hand) - x;
    if (Math.abs(cross) > .24 || Math.abs(offset) > .125) return { ...stop,x:z < RAIL + .68 ? 0 : clamp(offset * 6,-1,1),z:cross };
    /* A tap on the engine can leave a little speed from walking up to it. Only a push
       along the rail may move the wheels and use up the maker's first hint. */
    if (w.x) rolling = true;
    return { ...stop,x:w.x,z:cross };
  }
  function report(row) {
    const people = row.filter(v => v.kind === 'κ'), out = people.filter(v => v.out);
    short = null;
    if (step === 'wait') { step = 'first'; s.top.bright(false); return; }
    if (wordOf(row) === 'Εκκπ' && out.length === 2) { outcome = true; return; }
    if (yard.all.every(v => v.kind !== 'κ' || v.out)) {
      if (!whole) sound('right');
      whole = true; reply = CALL.whole;
    } else if (out.length && out.length === people.length) {
      outside = yard.all.find(v => v.kind === 'κ' && !v.out); reply = CALL.outside;
    } else call(!people.length ? CALL.empty : !out.length ? CALL.again : CALL.some);
  }
  function update(dt) {
    if (step === 'wait') s.top.bright(true);
    if (!reply) outside = null;
    if (flight) { flight.t += dt; if (flight.t >= .44) finish(); else flight.run(flight.t / .44); }
    if (taking && !yard.busy()) carry(taking);
    if (hand?.rail && rolling && Math.abs(pos().z - LANE) < .09 && Math.abs(pos().x - centre(hand)) <= .28 && Math.abs(game.motor.body.vx) > .01) {
      const d = pos().x - centre(hand);
      if (Math.abs(d) > .0001 && Math.sign(d) === Math.sign(game.motor.body.vx)) {
        const moved = roll(hand,d);
        game.motor.body.x += moved - d;
      }
    }
    for (const row of yard.tick(dt,1.55,!flight)) report(row);
    /* When only a wheel's width is left, let the train coast into the stop. */
    if (short && short.v.rail && !flight && !yard.busy()) {
      const row = yard.row(short.v), gap = row[0].x - stop(row);
      if (gap > .00001 && gap < .25) roll(short.v,-Math.min(gap,dt * 1.45));
    }
    if (short && (short.t += dt) >= .64) {
      if (short.v.rail && !stopped(yard.row(short.v))) call(CALL.short);
      short = null;
    }
    if (step === 'first' && !yard.busy()) { step = 'free'; s.tell(CALL.none,() => s.pointAt(at(centre(yard.all[1]),RAIL))); }
    else if (outcome && !yard.busy()) { outcome = false; step = 'won'; release(); s.tell(CALL.won); s.win(); }
    else if (reply && !yard.busy()) {
      const v = outside || (reply === CALL.wide && yard.all[1]);
      /* The other coach may be anywhere on the wood. Speak on the opposite side. */
      s.tell(reply,v ? () => s.pointAt(at(centre(v),v.z)) : null,outside ? centre(v) > 0 ? 'left' : 'right' : '');
      reply = null;
    }
    if (step === 'free' && !lifted && (age += dt) >= 20) {
      if (!hint.visible) { sound('pencil'); hint.visible = true; }
      const v = yard.all.slice(1).sort((a,b) => distance(a) - distance(b))[0]; hint.position.set(centre(v),.12,RAIL + .34);
    }
    show();
  }
  function pointed(x,z) {
    const rail = Math.abs(z - RAIL) < .65;
    if (hand) return { points:[],spots:[],along() {
      if (!hand) return;
      path = intent = null;
      if (rail && carried()) around(clamp(x,-5.65,5.6));
      else if (rail) intent = { x,z:LANE };
      else if (carried()) intent = { x,z };
      else intent = { x:pos().x,z:LANE + 1 };
    } };
    const v = yard.all.find(o => Math.abs(x - centre(o)) < .4 && Math.abs(z - o.z) < .62);
    if (v) return { ...at(centre(v),v.rail ? LANE : v.z + (pos().z > v.z ? .8 : -.8)), spots:[], along:() => take(v) };
    return { ...at(x,z),spots:[] };
  }
  const action = { id:'station-grip', get x() { return hero.x; },get z() { return hero.z; }, when:() => s.on && step !== 'won' && !!(hand || !s.byBlock() && nearest()),
    verb:() => hand ? carried() ? close() ? HAND.set : HAND.down : HAND.let : nearest()?.rail ? HAND.grip : HAND.up, title:() => yard.name(hand || nearest()), do:use };
  return {
    drive, update, pointed, spots:[action], get step() { return step; }, get hand() { return hand; }, get outside() { return outside; },
    start() { reply = short = path = intent = wall = pushing = null; whole = lifted = outcome = false; lean = age = knocks = 0; step = 'wait'; yard.set('πκκ',1.6); },
    enter() { s.top.bright(step === 'wait'); },
    leave() {
      s.top.bright(false); lean = 0; outside = reply = path = taking = intent = null; finish();
      if (carried()) land(true,true); else if (hand) release();
      yard.settle(); for (const m of marks) m.visible = false; hint.visible = false;
      if (step === 'first' || step === 'wait' && yard.all[0].still >= .35) step = 'free';
      /* He can walk off during the last hop. Keep the cheer for his return. */
      if (step !== 'won' && yard.all.every(v => v.rail) && wordOf(yard.row(yard.all[0])) === 'Εκκπ' && yard.all.filter(v => v.out).length === 2) outcome = true;
    },
    talk:() => step === 'wait' ? [CALL.roll] : CALL.wide,
    goal:() => ({ text:carried() ? TASK.fit : step === 'wait' || step === 'first' ? hand ? TASK.roll : TASK.push : whole ? TASK.whole : TASK.swap, at:hand ? null : at(centre(yard.all[1]),yard.all[1].z) })
  };
}

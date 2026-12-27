/* The one set of rolling stock used in all three games. The wheels wait for the passengers on the way out and for the hook while it has a load.
   Every movement has an end position, so walking away can finish it without running a timer in the empty room. */
import * as THREE from 'three';
import { RAIL, centre, clamp, rest, roll, rows, train, width } from './line.js';
import { HAND } from './words.js';
import { brass, ink, oak, solid, toy, wood } from './wood.js';

export const unit = t => clamp(t, 0, 1);
export const ease = t => unit(t) ** 2 * (3 - 2 * unit(t));
const mix = (a, b, k) => a + (b - a) * ease(k);
const height = v => v.kind === 'Ε' ? .62 : v.kind === 'κ' ? .57 : v.stones ? .5 : .27;
export function station({ group, at, game, sound }) {
  const b = wood();
  /* The upright is to one side so the stones can pass under the beam. */
  b.bar(.43,.14,-4.5,.34,.12,.19,ink); b.bar(.43,.58,-4.5,.14,.95,.15,brass);
  b.bar(.22,1.08,-4.5,.56,.12,.15,oak);
  /* Pull the tip in between loads. Otherwise a wagon lifted straight up would go through the crane. */
  const park = -4.25;
  b.bar(0,1.08,-4.85,.13,.14,1.17,oak);
  const gantry = b.build(group,-2.16), wire = wood(), tip = wood();
  tip.bar(0,0,-.31,.1,.09,.78,brass);
  const arm = tip.build(gantry,0,1.08,park);
  wire.bar(0,-.5,0,.026,1,.026,ink);
  const cable = wire.build(gantry,0,1.04,RAIL), claw = wood();
  claw.bar(0,0,0,.13,.076,.112,ink); claw.bar(0,-.046,0,.08,.063,.078,brass);
  const hook = claw.build(gantry,0,.88,RAIL);
  const pool = Object.fromEntries(Object.entries({ Ε:1,κ:2,π:3 }).map(([k,n]) => [k,Array.from({ length:n },(_,i) => toy(group,k,i))]));
  let foot, all = [], jobs = [], crane = null, wheels = 0, locked = 0;
  /* One detachable light. Keep it with the moving piece, so the slit hides the light too. */
  const bead = wood();
  bead.bar(.28,.439,.14,.037,.454,.037,ink);
  bead.turn(.28,.69,.14,[[-.062,.032],[0,.069],[.053,.046]],'#ff2920');
  bead.turn(.28,.74,.14,[[0,.03],[.014,.021]],'#fff280');
  const tail = bead.build(group); tail.visible = false;
  function light(v) {
    tail.visible = !!v;
    if (v) { v.car.add(tail); tail.position.set(0,0,0); }
  }
  function nearest() {
    const { x,z,yaw } = game.hero, p = at(0,0);
    const d = (v,k) => Math.hypot(x + k * Math.sin(yaw) - p.x - centre(v), z + k * Math.cos(yaw) - p.z - v.z);
    return all.filter(v => v.car.visible && !v.flying && d(v,0) <= 1.22).sort((a,b) => d(a,.35) - d(b,.35))[0];
  }
  function set(word, x, lit = false) {
    for (const { car,load } of Object.values(pool).flat()) {
      car.visible = false; car.scale.setScalar(1); group.add(car); car.rotation.set(0,0,0);
      if (load) { car.add(load); load.position.set(0,.234,0); }
    }
    jobs = []; crane = null; wheels = locked = 0;
    const count = { Ε: 0, κ: 0, π: 0 };
    all = train(word,x);
    for (const v of all) {
      Object.assign(v, pool[v.kind][count[v.kind]++], { hop: 0 });
      v.car.visible = true;
      paint(v); position(v);
    }
    light(lit && all.at(-1)); resetHook(); return all;
  }
  function position(v) {
    if (v.car.parent !== group || v.flying) return;
    v.car.position.set(centre(v), v.rail ? 0 : -.058, v.z);
    const key = [v.x,v.z,height(v)].join();
    if (key !== v.key) { v.key = key; v.body = solid(at,centre(v),v.z,.72,width(v),height(v)); }
  }
  function paint(v) {
    if (!v.flap) return;
    const k = v.hop, bob = v.bob || 0;
    v.flap.rotation.x = -1.53 * ease(k * 4) - .24 * Math.abs(Math.sin(3 * Math.PI * bob));
    v.pegs.forEach((p,i) => {
      const t = unit((k - .21 - .27 * i) / .52);
      p.position.z = mix(0, -.77 - i * .12, t);
      p.position.y = mix(.236,.17,t) + .36 * Math.sin(Math.PI * t) + .105 * Math.sin(Math.PI * bob);
      p.rotation.x = -.3 * Math.sin(2 * Math.PI * t);
    });
  }
  /** Finish a lift before the crane travels. Its load now belongs to the heap even if the player leaves. */
  function resetHook() {
    hook.position.set(0,.88,park); arm.position.z = cable.position.z = park; cable.scale.y = .16;
  }
  function hoist(dt, seconds) {
    if (!crane && jobs.length) {
      const v = jobs.shift(), x = centre(v);
      const free = [-2.94,-1.85,-.76].filter(h => !all.some(o => o.heap === h));
      v.heap = free.sort((a,b) => Math.abs(x - a) - Math.abs(x - b))[0];
      crane = { v, from: gantry.position.x, x, t: 0, heap:v.heap };
      sound('crane', { rate: 1.5, gain: .65 });
    }
    if (!crane) return;
    const { v, x, from, heap } = crane, k = crane.t += dt / seconds;
    gantry.position.x = mix(from,x,k / .22) + (heap - x) * ease((k - .56) / .24);
    const z = mix(park,RAIL,k / .22) - 1.79 * ease((k - .56) / .24) + (park + 5.39) * ease((k - .9) / .1);
    arm.position.z = Math.max(park,z);
    const y = .88 - .34 * (ease((k - .22) / .16) - ease((k - .38) / .18)) - .13 * (ease((k - .8) / .1) - ease((k - .9) / .1));
    hook.position.set(0,y,z); cable.position.z = z; cable.scale.y = 1.04 - y;
    if (k >= .38) {
      if (v.load.parent !== group) group.add(v.load);
      if (k >= .9) v.load.position.set(heap,.424,-5.39);
      else v.load.position.set(gantry.position.x,y - .306,z);
      if (k >= .9 && v.stones) { v.stones = false; sound('stone'); }
    }
    if (k >= 1) { crane = null; resetHook(); }
  }
  const busy = () => locked > 0 || !!crane || jobs.length > 0 || all.some(v => v.returning);
  function recall(row) {
    for (const v of row) if (v.out && v.hop > 0 && !v.returning) { v.returning = true; sound('pebble', { gain: .6 }); }
    return busy();
  }
  function knock(hit) {
    if (hit === 'hook') sound('couple');
    else if (hit === 'end') sound('tock');
    else { sound('plank'); game.shake(.16); }
  }
  function move(v, dx) {
    const result = roll(all,v,dx);
    wheels += Math.abs(result.moved);
    if (wheels >= .4) { wheels -= .4; sound('tock',{ gain: .32 }); }
    return result;
  }
  function tick(dt, seconds = 1.55, arrive = true) {
    locked = Math.max(0, locked - dt);
    const came = arrive ? rest(all,dt) : [];
    for (const row of came) {
      let i = 0;
      for (const v of row) {
        if (v.stones && !jobs.includes(v) && crane?.v !== v) jobs.push(v);
        if (!v.flap) continue;
        if (v.out && !v.hop) {
          v.hop = -i++ * .15; v.opening = true; locked = Math.max(locked,.85 - v.hop);
          sound('doors',{ gain:.65, rate:1.75 });
        } else if (!v.out) { v.bob = 1; sound('locked',{ gain:.65, rate:1.6, delay:i++ * .1 }); }
      }
    }
    for (const v of all) {
      if (v.returning) { v.hop = Math.max(0,v.hop - dt * 3); if (v.hop === 0) { v.returning = v.out = false; v.still = 0; } }
      if (v.opening) {
        const old = v.hop; v.hop = Math.min(1,old + dt / .85);
        for (const k of [.21,.48]) if (old < k && v.hop >= k) sound('pebble',{ rate: 1 + k });
        if (v.hop === 1) v.opening = false;
      }
      if (v.bob) v.bob = Math.max(0,v.bob - dt * 2);
      paint(v);
    }
    hoist(dt,seconds);
    for (const v of all) position(v);
    return came;
  }
  function settle() {
    for (const v of all) if (v.returning) v.still = 0;
    do tick(3); while (busy());
  }
  return { set, light, tail, nearest, name:v => v?.kind === 'π' && !v.stones ? HAND.bare : HAND[v?.kind], get all() { return all; }, move, tick, settle, knock, busy, recall, row: v => rows(all).find(r => r.includes(v)),
    get solids() {
      if (foot?.at !== gantry.position.x || foot.tip !== arm.position.z) {
        const x = gantry.position.x, tip = arm.position.z, d = tip + .08 + 5.44;
        /* His breast reaches the underside of the beam, even on the opposite side of the track. */
        const beam = solid(at,x,-5.44 + d / 2,.17,d,1.15); beam.y0 = .76;
        foot = { at:x,tip,body:solid(at,x + .43,-4.5,.34,.19,1.1),beam };
      }
      return [foot.body,foot.beam,...all.filter(v => v.car.visible && v.car.parent === group && !v.flying).map(v => v.body)]; } };
}

/** Lift straight up out of the hooks first. Keep the piece upright until it is clear of its neighbours. */
export function arc(group, object, dest, high) {
  const from = object.position.clone(), rotation = object.quaternion.clone(), end = new THREE.Quaternion();
  return k => {
    const t = ease((k - .22) / .56);
    object.position.lerpVectors(from,dest,t);
    object.position.y = mix(from.y,high,k / .38) + (dest.y - high) * ease((k - .62) / .38);
    object.quaternion.slerpQuaternions(rotation,end,t);
  };
}

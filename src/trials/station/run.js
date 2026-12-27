/* When the maker has the train. The same wheels, stops, passengers and loads answer a step on a tile and a lamp on the drawing. */
import * as THREE from 'three';
import { RAIL, centre, rear, start as departure, stop } from './line.js';
import { arc, unit } from './station.js';
import { CALL, HAND } from './words.js';

export function passing(s) {
  const { yard, pos, sound, game, call } = s;
  let t, phase, speed, quick, flights, waiting, hand;
  /* Beside the rails, where E shows it to the signal, he is not in its way. */
  const blocks = (x0,x1) => Math.abs(pos().z - RAIL) < .62 && pos().x >= x0 - .72 && pos().x <= x1 + .72;
  function release() {
    if (hand) { s.maker.pose('idle'); s.maker.look('hero'); hand = false; }
  }
  function reset() { release(); quick = false; speed = 1; t = 0; phase = ''; waiting = false; }
  function wait(from,to) {
    const now = blocks(from,to);
    if (now && !waiting) { if (s.box()) sound('whistle'); else { sound('tock'); call(CALL.mine); } }
    if (!now && waiting) call('');
    return waiting = now;
  }
  function start(push) {
    phase = 'in'; t = 0; hand = push;
    if (hand) s.maker.pose('point');
  }
  /* If this train is coming back for a correction, put its loads back too.
     The player must see the same stones when pointing out the wrong arrow. */
  function out(refill) {
    phase = 'out';
    if (!refill) return;
    flights = yard.all.filter(v => v.rail && v.load && !v.stones).map(v => ({
      v, fly:arc(s.group,v.load,new THREE.Vector3(centre(v),.234,RAIL),1.76)
    }));
    if (flights.length) { phase = 'refill'; t = 0; }
  }
  /** Pack the back one first. The same path backwards puts the engine down first. */
  function pack(out,list = yard.all) {
    release();
    if (out && yard.recall(yard.all)) { phase = 'recall'; return; }
    t = 0; phase = out ? 'box' : 'set';
    flights = [...list].sort((a,b) => a.x - b.x).map((v,i) => {
      v.flying = true;
      return { v, delay:(out ? list.length - 1 - i : i) * .34, fly:arc(s.group,v.car,new THREE.Vector3(3.2,.32,-4.8),2.7) };
    });
    carry(0);
  }
  function carry(dt) {
    const out = phase === 'box';
    if (dt && !out && wait(yard.all[0].x,rear(yard.all))) return;
    t += dt;
    for (const { v,delay,fly } of flights) {
      const k = unit((t - delay) / .64), u = out ? k : 1 - k;
      v.car.visible = u < 1;
      fly(u); v.car.scale.setScalar(Math.min(1,(1 - u) * 4));
      if (!out && k === 1 && v.flying) { v.flying = false; sound('couple'); }
    }
    if (t >= .64 + flights.at(out ? 0 : -1).delay) phase = 'done';
  }
  function tick(dt, rate, seconds) {
    const cars = yard.all.filter(v => v.rail).sort((a,b) => a.x - b.x), v = cars[0];
    if (phase === 'refill') {
      const { v,fly } = flights[0];
      fly(unit(t += dt * 2));
      if (t >= 1) {
        v.car.add(v.load); v.load.position.set(0,.234,0); v.stones = true; delete v.heap;
        sound('stone'); t = 0; flights.shift();
        if (!flights.length) phase = 'out';
      }
    } else if (phase === 'recall') {
      yard.tick(dt,seconds,false);
      if (!yard.busy()) pack(true);
    } else if (phase === 'in' || phase === 'out') {
      const back = phase === 'out', to = back ? departure(cars.length - 1) : stop(cars), dx = to - v.x;
      if (wait(Math.min(v.x,to),rear(cars) + Math.max(0,dx))) return;
      if (back && yard.recall(cars)) { yard.tick(dt,seconds,false); return; }
      yard.move(v,Math.sign(dx) * Math.min(Math.abs(dx),dt * rate));
      if (hand) s.maker.look(s.at(centre(v),RAIL));
      yard.tick(0,seconds,false);
      if (Math.abs(to - v.x) < .00001) {
        if (!back) yard.knock('stop');
        phase = back ? 'done' : 'stop';
      }
    } else if (phase === 'stop') {
      yard.tick(dt,seconds);
      if (v.still >= .35 && !yard.busy()) phase = 'landed';
    } else if (phase === 'box' || phase === 'set') carry(dt);
  }
  const fast = { id:'station-fast',get x() { return game.hero.x; },get z() { return game.hero.z; },verb:HAND.fast,title:'',when:() => s.on && s.automatic() && !quick && speed === 1 && !s.byBlock(),do() { if (speed === 1 && !quick && s.automatic()) { speed = 3; s.faster(); sound('switch'); } } };
  const guard = { id:'station-mine',get x() { return game.hero.x; },get z() { return game.hero.z; },verb:HAND.grip,title:() => yard.name(near()),when:() => s.on && !s.box() && !s.automatic() && !!near(),do() { call(CALL.mine); sound('tock'); } };
  function near() { return yard.all.find(v => v.car.visible && !v.flying && Math.hypot(centre(v) - pos().x,RAIL - pos().z) < 1.05); }
  reset();
  return { tick, start, out, pack, reset, blocks, wait, fast, guard, get phase() { return phase; },get waits() { return !!waiting; }, fastFor(seen) { quick = seen; }, get speed() { return quick ? 3 : speed; } };
}

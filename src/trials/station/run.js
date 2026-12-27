/* When the maker has the train. The same wheels, stops, passengers and loads answer a step on a tile and a lamp on the drawing. */
import * as THREE from 'three';
import { RAIL, WAIT, centre, rear, stop } from './line.js';
import { arc, unit } from './station.js';
import { CALL, HAND } from './words.js';

export function passing(s) {
  const { yard, pos, sound, game, call } = s;
  let t, phase, speed, flights, waiting, hand;
  const blocks = (x0,x1) => Math.abs(pos().z - RAIL) < .72 && pos().x >= x0 - .72 && pos().x <= x1 + .72;
  function release() {
    if (hand) { s.maker.pose('idle'); s.maker.look('hero'); hand = false; }
  }
  function reset() { release(); speed = 1; t = 0; phase = ''; waiting = false; }
  function wait(from,to) {
    const now = blocks(from,to);
    if (now && !waiting) { sound('tock'); call(CALL.mine); }
    return waiting = now;
  }
  function start(push) {
    phase = 'in'; t = 0; hand = push;
    if (hand) s.maker.pose('point');
  }
  /** Pack the back one first. The same path backwards puts the engine down first. */
  function pack(out) {
    release();
    if (out && yard.recall(yard.all)) { phase = 'recall'; return; }
    t = 0; phase = out ? 'box' : 'set';
    flights = [...yard.all].sort((a,b) => a.x - b.x).map((v,i) => {
      v.flying = true;
      return { v, delay:(out ? yard.all.length - 1 - i : i) * .34, fly:arc(s.group,v.car,new THREE.Vector3(3.2,.32,-4.8),2.7) };
    });
    carry(0);
  }
  function carry(dt) {
    const out = phase === 'box';
    if (dt && !out && wait(WAIT,rear(yard.all))) return;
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
    const cars = yard.all, v = cars[0];
    if (phase === 'recall') {
      yard.tick(dt,seconds,false);
      if (!yard.busy()) pack(true);
    } else if (phase === 'in' || phase === 'out') {
      const back = phase === 'out', to = back ? WAIT : stop(cars), dx = to - v.x;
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
  const fast = { id:'station-fast',get x() { return game.hero.x; },get z() { return game.hero.z; },verb:HAND.fast,title:'',when:() => s.on && s.automatic() && !s.byBlock() && !near(),do() { speed = 3; sound('switch'); } };
  const guard = { id:'station-mine',get x() { return game.hero.x; },get z() { return game.hero.z; },verb:HAND.grip,title:() => HAND[near()?.kind],when:() => s.on && !!near(),do() { call(CALL.mine); sound('tock'); } };
  function near() { return yard.all.find(v => v.car.visible && !v.flying && Math.hypot(centre(v) - pos().x,RAIL - pos().z) < 1.05); }
  reset();
  return { tick, start, pack, reset, blocks, fast, guard, get phase() { return phase; }, get speed() { return speed; }, out() { phase = 'out'; } };
}

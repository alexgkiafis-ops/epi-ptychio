/* After the last demonstration the same four pieces belong to the player. Keep their places on the table
   even while they are away, so taking the middle wagon out and coming back later both work. */
import { Vector3 } from 'three';
import { BOX, admits, LANE, LENGTH, PITCH, RAIL, WAIT, centre, put } from './line.js';
import { arc, ease, unit } from './station.js';
import { rim } from './wood.js';
import { HAND, TALLY } from './words.js';

export function box({ yard,group,game,at,sound,pos,byBlock },show) {
  const { hero } = game, rings = [rim(group,false),rim(group,true)];
  /* The letters are the same ones on the arrows. No new colour code at the last minute. */
  let counting = false;
  const tally = game.label({ at:{ ...at(-2.51,RAIL),y:.16 },look:'slate hot',through:true,far:60,when:() => counting });
  function count(n) {
    counting = n > 0;
    if (counting) tally.set?.(TALLY(n,BOX.length,BOX[n-1],admits(BOX[n-1])));
  }
  let train = [], jobs, time, hop, waiting;
  const place = (v,i) => {
    const n = train.indexOf(v);
    put(v,n < 0 ? -5.25 + .85 * (i - 1) - LENGTH / 2 : WAIT + PITCH * n,n < 0 ? -2.6 : RAIL);
  };
  function hide() { for (const r of rings) r.visible = false; }
  function restore(order = []) {
    const stock = yard.set('κκππ');
    train = [stock[0],...order.map(i => stock[i])];
    stock.forEach(place); yard.tick(0,1,false); yard.light(train.at(-1)); hide();
  }
  function move(open,change) {
    hide(); time = 0;
    const tail = yard.tail, start = tail.parent.position.clone();
    jobs = [];
    yard.all.forEach((v,i) => {
      const from = v.x, rail = v.rail;
      place(v,i);
      if (open && !i || !open && v.rail === rail && from === v.x) return;
      const slide = !open && rail && v.rail;
      v.flying = true;
      if (open) v.car.position.set(3.2,.32,-4.8);
      const delay = open ? .23 * (i - 1) : slide ? .17 : change ? 0 : .15 * i;
      const fly = arc(group,v.car,new Vector3(centre(v),v.rail ? 0 : -.058,v.z),2.6);
      jobs.push({ v,delay,run(k) {
        if (slide) v.car.position.x = from + (v.x - from) * ease(k) + LENGTH / 2;
        else fly(k);
        if (open) v.car.scale.setScalar(unit(k * 4));
      } });
    });
    yard.light(train.at(-1));
    start.sub(tail.parent.position);
    hop = t => { tail.position.copy(start).multiplyScalar(1 - ease(t)); tail.position.y += .44 * Math.sin(Math.PI * t); };
    tick(0);
  }
  function tick(dt) {
    time += dt;
    for (const { v,delay,run } of jobs) {
      if (!v.flying) continue;
      const k = unit((time - delay) / .64);
      if (k > .5 && Math.hypot(pos().x - centre(v),pos().z - v.z) < .68) {
        time -= dt; if (!waiting) sound('whistle'); waiting = true; return false;
      }
      run(k);
      if (k === 1) { v.flying = false; sound('couple'); }
    }
    waiting = false; hop(unit(time / .64)); yard.tick(0,1,false);
    return jobs.every(j => !j.v.flying);
  }
  function nearest() { return !byBlock() && yard.nearest(); }
  function light() {
    hide(); const v = nearest();
    if (v) { const r = rings[Number(v.kind === 'π')]; r.visible = true; r.position.set(centre(v),v.rail ? .12 : .06,v.z); }
  }
  function use(v) {
    if (!v) return;
    if (v === train[0]) { hide(); show(train.slice(1).map(o => o.kind).join('')); return; }
    if (v.rail) train.splice(train.indexOf(v),1); else train.push(v);
    move(false,true); show();
  }
  const action = { id:'station-box',floor:true,get x() { return hero.x; },get z() { return hero.z; },when:() => !!nearest(),
    verb:() => nearest() === train[0] ? HAND.show : nearest()?.rail ? HAND.uncouple : HAND.couple,
    title:() => nearest() === train[0] ? '' : yard.name(nearest()),do:() => use(nearest()) };
  function pointed(x,z) {
    const v = yard.all.find(v => Math.abs(x - centre(v)) <= .43 && Math.abs(z - v.z) < .6);
    if (v) return { ...at(centre(v),v.rail ? LANE : v.z + .79),spots:[],along:() => {
      if (action.when() && Math.hypot(centre(v) - pos().x,v.z - pos().z) < 1.3) use(v);
    } };
  }
  return { action,pointed,tick,light,hide,restore,count,order:() => train.slice(1).map(v => yard.all.indexOf(v)),
    open() { restore(); move(true); }, empty() { train.length = 1; move(false); } };
}

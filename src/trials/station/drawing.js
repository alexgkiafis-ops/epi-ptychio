/* The signal reads the player's own drawing, one wagon at a time. A missing arrow pauses that very reading.
   A wrong lamp first shows what it would do to the passengers, then gives the whole drawing back to the player. */
import * as THREE from 'three';
import { MAKER } from '../../content/talk.js';
import { GOAL } from '../lines.js';
import { box } from './box.js';
import { createDiscs } from '../../courses/k25/land/discs.js';
import { admits, BOX, centre, clamp, RAIL } from './line.js';
import { astray, broken, lost, next, parade, read as accepts } from './reader.js';
import { signs } from './signs.js';
import { ink, rim, toy, wood, yellow } from './wood.js';
import { CALL, KEY, SAYS, TASK, HAND, arrow } from './words.js';

function projector(group,yard) {
  const halo = rim(group,true), from = new THREE.Vector3(1.15,1.3,-4.24), to = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.056,.332,1,12,1,true),new THREE.MeshBasicMaterial({ color:0xffe379,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide }));
  group.add(beam);
  return (v,bright = false) => {
    /* The next wagons are still there. Keep their colours down until it is their turn. */
    for (const o of yard.all) {
      const k = !v || !o.rail || o.x < v.x ? 1 : o === v ? bright ? 2.6 : 1.55 : .32;
      o.car.traverse(piece => { if (piece.material) piece.material.color.setScalar(k); });
    }
    halo.visible = beam.visible = !!v;
    if (!v) return;
    halo.position.set(centre(v),.121,RAIL);
    to.set(centre(v),.29,RAIL); beam.position.lerpVectors(from,to,.5);
    beam.scale.y = to.subVectors(from,to).length(); beam.quaternion.setFromUnitVectors(up,to.normalize());
  };
}
export async function drawing(s) {
  const { group,game,at,rest,yard,run,top,call,sound,hold,maker } = s, { hero } = game;
  let step, word = '', t, i, green, right, tour = -1, finished, open, demo, finale, fault, saved, order, serial = 0, intro, announced;
  let four, count, repaired;
  const seen = [], stock = box(s,show);
  /* A clear line for each row of signs beyond the loops, even with both letters on a loop.
     Turn the last one inwards so it also clears the numbered blocks. */
  const places = [-4.1,-.28,3.54,-3.54,.28,4.1].map((x,i) => {
    const far = i < 3, p = at(x,far ? 1.54 : 4.14);
    return { id:'p' + i,x:p.x,y:p.z,arms:i ? undefined : 270,loop:[0,0,0,180,180,247][i],name:' ',wide:0,stubs:!i ? { κ:0,π:75 } : far ? { κ:75,π:0 } : i === 5 ? { κ:240,π:35 } : { κ:90,π:180 } };
  });
  const lamp = projector(group,yard); lamp(null);
  const corner = toy(group,'π',0).car;
  corner.visible = false; corner.position.set(-3.04,0,RAIL);
  /* The whole route lights up together. Sound the verdict once, without the course's
     separate chime for each arrow, which isn't part of the station's sound set. */
  const floor = Object.create(game,{ sound:{ value:(name,o) => { if (name !== 'shine') sound(name,o); } } });
  const D = await createDiscs(floor,{ id:'station',places,alphabet:['κ','π'],face:Math.PI,r:.95,near:true,start:'p0' },{
    passes:false,post:null,y:.012,yours:{ start:true,finals:true },says:SAYS,see:[at(-5.9,RAIL),at(6.1,RAIL),{ ...at(1.15,-4.5),up:2.3 }],
    on:{ take,lay,start:() => changed(),final:() => changed(false,true),drop }
  },rest);
  /* The floor writes its own world coordinates even though our parent has already moved. */
  const origin = at(0,0), boards = signs(game,places,origin);
  /* The same little brass light waits at the foot of the signal until it has a start. */
  const waiting = D.group.getObjectByName('rolling lantern').clone();
  group.add(waiting); waiting.visible = false; waiting.scale.setScalar(.87);
  function park() { waiting.position.set(.35,.07,-4.47); }
  park();
  D.group.position.set(-origin.x,0,-origin.z); group.add(D.group); D.group.visible = false;
  /* When the slit folds away the pigeon can still be standing on its footprints. */
  game.label({ at:{ ...at(2.1,-2.74),y:.035 },through:true,far:60,look:'slate dark',text:KEY,when:() => D.group.visible });
  D.show({ names:false },{ now:true });
  const point = state => D.where({ state }), first = point('p0');
  const idle = () => ['start','stuck','edit','box'].includes(step);
  const automatic = () => !idle() && !intro && !['end','open','couple','empty'].includes(step);
  const due = () => fault?.arrow ?? (step === 'stuck' ? [D.lit,word[i - 1]] : null);
  const target = () => due()?.[0] ?? (step === 'start' ? 'p0' : D.lit);
  /* The plain lets a nearby plate win at the rim. Here the whole circle has one meaning, for a finger as well as a foot. */
  for (const spot of D.spots) {
    const [,id,k] = spot.id.split('-'), when = spot.when, title = spot.title;
    if (typeof title === 'function') spot.title = () => title().replace(/ ·\s*$/,'');
    if (k === 'κ' || k === 'π') spot.when = () => !D.over && when() && (step !== 'box' || !stock.action.when());
    if (k === 'start' || k === 'final') spot.when = () => !D.held && id === D.over && (k === 'start' ? step === 'start' && id === 'p0' : step === 'box' || step === 'edit' && !fault && id === D.lit);
    if (k === 'take') Object.assign(spot,{ when:() => !D.held && id === D.over && due()?.[0] === id,
      verb:() => fault ? HAND.up : HAND.grip,title:() => arrow(due()?.[1]),do:() => D.take(...due()) });
  }
  const beside = stock.action.when;
  stock.action.when = () => step === 'box' && !D.held && !D.over && beside();
  const ground = D.spots.find(o => o.ground).ground, pointed = ground.pointed;
  ground.inside = () => true;
  ground.pointed = (x,z) => {
    const id = D.plan.disc(x,z);
    if (id && (D.held || D.there(id))) return { ...point(id),spots:D.spots.filter(o => o.id === 'station-' + id || o.id.startsWith('station-' + id + '-') && !/[κπ]$/.test(o.id)) };
    if (step === 'box' && !D.held) {
      const touch = stock.pointed(x - origin.x,z - origin.z);
      if (touch) return touch;
    }
    return idle() ? pointed(x,z) : { x,z,spots:[] };
  };
  const mark = () => D.plan.world(...D.plan.mark('p0').pts[1]);
  /* A dotted pencil guide shows where the solid > will go. It is not part of the player's machine. */
  const pencil = wood(), pts = D.plan.mark('p0').pts;
  for (const end of [pts[0],pts[2]]) for (let k=0;k<5;k++) {
    const [x,z] = pts[1], p = D.plan.world(x + (end[0]-x)*k/4,z + (end[1]-z)*k/4);
    if (k || end === pts[0]) {
      pencil.bar(p.x-origin.x,.081,p.z-origin.z,.15,.02,.15,ink);
      pencil.bar(p.x-origin.x,.096,p.z-origin.z,.106,.025,.106,yellow);
    }
  }
  const guide = pencil.build(group); guide.visible = false;
  const remove = { id:'station-mark',get x() { return mark().x; },get z() { return mark().z; },reach:.52,round:.52,
    ...SAYS.mark({ what:'start',there:true }),when:() => !D.over && !!D.start && !D.held && step === 'box',do:() => D.put('start',D.start) };
  function stage(name) {
    step = name; t = 0; fault = null;
    guide.visible = name === 'start' && !D.start && s.on;
    if (name === 'start') { D.lamp(null); park(); waiting.visible = s.on; }
    D.dim(false); D.hint(null); D.may(null); D.blame(null);
    if (!idle()) return;
    run.reset();
    if (step === 'edit') fault = astray(D.machine,word,boards.meaning);
    if (fault) { D.blame(fault); D.lamp(fault.arrow[0]); lamp(yard.all[fault.i]); }
    if (due()) D.may({ arrows:[due()] });
    if (name === 'box') D.may({ arrows:true,centre:'final',to:D.laid });
    if (name === 'start') D.may({ centre:'start',to:['p0'] });
  }
  function take({ from,letter,was }) {
    saved = { from,letter,was };
    D.may({ to:null }); hold(true); stock.hide();
    if (fault) { D.lamp(from); lamp(yard.all[fault.i]); top.lamp(null); }
  }
  function lay(e) {
    for (const id of lost(D.machine)) { D.sink(id); boards.remove(id); }
    if (e.fresh) boards.add(e,due() && word.slice(0,fault?.i ?? i));
    changed(true);
  }
  function drop() {
    const { from,letter,was } = saved;
    if (was) D.wire([[from,letter,was]]);
    if (fault) { D.blame(fault); top.lamp(green); }
    hold(false);
  }
  function dark() { corner.visible = waiting.visible = false; stock.count(0); lamp(null); D.lamp(null); top.lamp(null); stock.hide(); }
  function reveal(yes) {
    /* p0 was built up. Only the five places built down have a spring to raise them after a sink. */
    boards.show(yes); D.group.visible = yes; if (!yes) guide.visible = false;
  }
  function clear() {
    D.clear(); boards.clear(); seen.length = 0; order = []; open = finished = finale = false; word = ''; tour = -1;
    reveal(false);
  }
  function begin() {
    dark(); demo = false; announced = null;
    intro = !D.start && !D.machine.moves.length;
    /* Leave the way down from the slit free while he walks to the first circle. */
    if (open) stock.restore(order); else yard.set(word,intro ? 3.8 : undefined,true);
    reveal(!intro); stage(intro ? 'come' : open ? 'box' : 'start');
  }
  function enter() {
    D.wake(true);
    if (intro) {
      maker.walk(first.x + 1.48,first.z - 1.1,{ run:true }); maker.look('hero'); stage('come');
    } else if (open) stage(D.start ? 'box' : 'start');
    else if (finale) finish();
    else if (!D.start) stage('start');
    else read();
  }
  function leave(switching) {
    ++serial;
    D.dim(false); D.drop(); dark(); D.hurry(); D.may(null); D.hint(null); D.blame(null); D.wake(false); D.update(0,game.time,hero);
    if (switching) reveal(false);
    else begin();
    run.reset();
  }
  function shine(n) {
    i = n; lamp((open ? yard.row(yard.all[0]) : yard.all)[i]);
    sound(!i ? 'whistle' : word[i - 1] === 'κ' ? 'wagon-b' : 'wagon-a',{ gain:.65 });
    stage('read');
  }
  function read() {
    repaired = false;
    run.fastFor(tour >= 0);
    top.lamp(null); D.lamp(D.start); shine(0);
  }
  function load(w,line) {
    call(''); announced = line; word = w; dark(); run.fastFor(tour >= 0);
    stage('pack'); run.pack(true);
  }
  function changed(laid = false,ring = false) {
    hold(false); call(''); top.lamp(null); stock.hide();
    if (!D.start) { dark(); stage('start'); return; }
    if (step === 'start' && !open) return stage('fly');
    waiting.visible = false;
    if (step === 'edit') repaired = true;
    if (ring && step === 'edit') return verdict();
    if (laid && due()) return shine(fault?.i ?? i);
    if (open) {
      const w = broken(D.machine);
      if (w === undefined) { stage('box'); return; }
      open = false; order = []; word = w; stock.empty(); stage('empty'); return;
    }
    read();
  }
  /* A leave or restart can finish a roll while its promise still waits. Only the current roll owns the lantern. */
  function roll() {
    const ticket = ++serial;
    stage('rolling');
    D.roll(word[i - 1]).then(q => {
      if (ticket !== serial) return;
      if (q) stage('read-next');
      else { s.handBack(); stage('stuck'); }
    });
  }
  function verdict() {
    green = D.finals.includes(D.lit); right = green === admits(word);
    lamp(null); top.lamp(green); sound('signal'); stage('lamp');
  }
  function comment() {
    if (demo) return;
    sound(right ? 'right' : 'wrong');
    if (!right) s.tell(green ? CALL.green : word ? CALL.red : CALL.first,() => {
      /* During his explanation leave the whole journey bright, including repeated circles. */
      const m = D.machine, path = [];
      let q = m.start;
      const route = [q];
      for (const letter of word) {
        const move = m.moves.find(([from,k]) => from === q && k === letter);
        path.push(move); q = move[2]; route.push(q);
      }
      D.dim(m.moves.filter(a => !path.includes(a))); D.hint({ states:route });
      for (const [from,k] of new Set(path)) D.shine(from,k);
    });
  }
  function show(w) {
    if (step !== 'box' || D.held) return;
    order = stock.order();
    if (w === undefined) { stage('couple'); return; }
    demo = true; word = w; read();
  }
  function finish() {
    stage('end'); run.reset(); stock.count(BOX.length);
    s.tell(CALL.end,() => s.pointAt(at(3.2,-4.8)));
  }
  function unpack() {
    maker.look(at(3.2,-4.8)); dark(); stage('unpack');
    if (yard.all.length > 1) run.pack(true,yard.all.slice(1)); else opening();
  }
  function opening() { stock.open(); order = []; stage('open'); }
  function complete() {
    if (demo) {
      demo = false; dark(); stock.restore(order); stage('box'); s.handBack(); return;
    }
    if (!right) { stage('edit'); s.handBack(); return; }
    if (finished) {
      const w = broken(D.machine);
      if (w === undefined) return unpack();
      return load(w,CALL.before);
    }
    if (tour >= 0) {
      if (++tour < four.length) return load(four[tour]);
      tour = -1; run.reset(); stage('count'); count = 0; return;
    }
    if (!seen.includes(word)) seen.push(word);
    const pending = next(D.machine,seen);
    if (pending.word === undefined) { tour = 0; four = parade(seen); }
    load(pending.word ?? four[0],pending.line);
  }
  function during(dt,time) {
    boards.light(dt,D.lit || (intro ? 'p0' : null),intro || !!D.held);
    /* A player can walk over to ask for help with the pencil in hand. Let it
       stretch only to the edge of the drawing, clear of the signs and track. */
    const z = clamp(hero.z-origin.z,.12,5.63) + origin.z;
    D.update(dt,time,D.held ? { x:hero.x,y:hero.y,z } : hero);
  }
  function update(dt,time) {
    dt *= run.speed; t += dt;
    if (guide.visible) guide.position.y = .036 * (1 + Math.sin(time * 5));
    if (idle() && !D.held) {
      const q = step === 'box' ? D.over : target();
      D.hint({ state:q, ...fault, socket:due() });
    } else D.hint(null);
    during(dt,time);
    if (step === 'come' && !maker.walking) {
      stage('talk');
      s.tell(s.won[1] ? [CALL.think,...CALL.draw] : CALL.alone,text => {
        if (text === CALL.think) return;
        const signal = text === CALL.draw[0] || text === CALL.alone[0] || text === CALL.alone[2];
        corner.visible = text === CALL.alone[1];
        top.lamp(signal ? 'both' : null);
        s.pointAt(signal ? at(1.15,-4.5) : corner.visible ? at(-3.4,-3.86) : first);
        if (!signal && !corner.visible && !D.group.visible) {
          waiting.visible = true; park(); reveal(true); D.hint({ state:'p0' }); sound('pencil');
        }
      });
    } else if (step === 'talk') {
      top.lamp(null); s.comes(); intro = false; stage('start');
    } else if (step === 'fly') {
      const k = Math.min(1,t/.78);
      /* Slip between the letter key and the first sign on the way down. */
      const up = Math.sin(k*Math.PI), bend = .52*up - .69*Math.sin(2*k*Math.PI);
      waiting.position.set(.35+(first.x-origin.x-.35)*k+bend,.08+1.6*up,-4.47+(first.z-origin.z+4.47)*k);
      if (k === 1) { waiting.visible = false; read(); }
    } else if (step === 'present') read();
    else if (step === 'read' && t >= .38) {
      if (i) roll(); else if (word) shine(1); else verdict();
    } else if (step === 'read-next' && t >= .17) {
      if (i < word.length) shine(i + 1); else verdict();
    } else if (step === 'lamp' && t >= .78) {
      if (green || !right && word || demo || repaired) { run.start(!green); stage('in'); }
      else { comment(); complete(); }
    } else if (step === 'in') {
      run.tick(dt,4,.9);
      if (run.phase === 'landed') { stage('there'); comment(); }
    } else if (step === 'there' && (!right && !demo || t > .96)) { run.out(demo || !right); stage('out'); }
    else if (step === 'out') {
      run.tick(dt,4,.9);
      if (run.phase === 'done') { maker.pose('idle'); complete(); }
    } else if (['pack','set','unpack'].includes(step)) {
      run.tick(dt);
      if (run.phase === 'done') {
        if (step === 'pack') { yard.set(word,undefined,true); run.pack(false); stage('set'); }
        else if (step === 'unpack') opening();
        else {
          if (announced && s.tell(announced)) stage('present'); else read();
          announced = null;
        }
      }
    } else if (step === 'count' && t >= .18) {
      t = 0;
      const w = BOX[count];
      if (accepts(D.machine,w) !== admits(w)) return load(w,CALL.before);
      stock.count(++count);
      if (count === BOX.length) { finished = finale = true; finish(); s.win(); }
    } else if (step === 'end') unpack();
    else if (step === 'box' && !D.held) { if (D.over) stock.hide(); else stock.light(); }
    else if (['open','couple','empty'].includes(step) && stock.tick(dt)) {
      if (step === 'empty') return load(word,CALL.before);
      if (step === 'open') {
        if (finale) { s.tell(CALL.box); finale = false; }
        maker.look('hero'); open = true; s.handBack();
      }
      stage('box');
    }
  }
  function goal() {
    if (intro) return MAKER.goals.hear;
    if (D.held && due()) return { text:TASK.arrow };
    if (step === 'start') return { text:TASK.start,at:first };
    if (step === 'stuck') return { text:TASK[word[i - 1]],at:point(D.lit) };
    if (step === 'edit') return { text:fault ? TASK.astray(fault.arrow[1]) : TASK.ring(admits(word)),at:point(target()) };
    if (step === 'box' || step === 'couple') return { tag:GOAL.tag,text:TASK.box };
    if (!['end','open','unpack'].includes(step)) return { text:TASK.watch };
  }
  function view(w,h) {
    /* On a short screen look from just above the track toward the circles. This brings the
       wagons forward without losing the back row or moving the view when a train comes in. */
    if (w > h && h < 485) return { yaw:Math.PI,pitch:1.94,reach:12.08,across:13.7,up:.32,about:{ ...at(0,-.92),k:1 } };
    return { yaw:Math.PI,pitch:1.55,reach:w < h ? 12.45 : 17.68,across:w < h ? 11.6 : 13.7,up:.32,about:{ ...at(0,w < h ? 2.46 : .87),k:1 } };
  }
  return {
    drawing:true,D,during,meaning:boards.meaning,get count() { return count; },start:begin,clear,enter,leave,update,view,goal,automatic,drop:() => D.drop(),talk:() => step === 'start' ? [CALL.begin] : due() ? s.played() ? CALL.circle : CALL.without : step === 'edit' ? [CALL.ring] : [],
    help(on) {
      if (!due()) return;
      lamp(yard.all[fault?.i ?? i],on); boards.light(0,D.lit,on);
    },
    get step() { return step; },get intro() { return intro; },get ending() { return ['end','unpack','open'].includes(step); },get box() { return open; },get word() { return word; },get i() { return i; },get tour() { return tour; },get green() { return green; },
    get spots() { return [remove,...D.spots,...(D.held || intro ? [] : step === 'box' ? [stock.action] : [run.guard])]; },get solids() { return D.solids; }
  };
}

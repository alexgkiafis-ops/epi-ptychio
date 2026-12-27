/* The signal reads the player's own drawing, one wagon at a time. A missing arrow pauses that very reading.
   A wrong lamp first shows what it would do to the passengers, then gives the whole drawing back to the player. */
import * as THREE from 'three';
import { MAKER } from '../../content/talk.js';
import { GOAL } from '../lines.js';
import { box } from './box.js';
import { createDiscs } from '../../courses/k25/land/discs.js';
import { admits, centre, RAIL } from './line.js';
import { FOUR, astray, broken, lost, next } from './reader.js';
import { ink, rim, wood, yellow } from './wood.js';
import { CALL, KEY, SAYS, TASK, HAND, arrow } from './words.js';

function projector(group) {
  const halo = rim(group,true), from = new THREE.Vector3(1.15,1.3,-4.24), to = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.056,.332,1,12,1,true),new THREE.MeshBasicMaterial({ color:0xffe379,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide }));
  group.add(beam);
  return v => {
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
  const shown = new Set(), seen = [], stock = box(s,show);
  /* The two rows of ENTRY, scaled about their middle. Importing the whole plain's layout here splits the shipped game into extra downloads. */
  /* Turn the last loop of each row away from the pieces on that edge. Even two letter tiles must clear them. */
  const places = [-5.51,-1.01,3.49,-3.49,1.01,5.51].map((x,i) => {
    const far = i < 3, p = at(x * 1.1 / 1.4,2.2 + (far ? -2 : 2) * 1.1 / 1.4);
    return { id:'p' + i,x:p.x,y:p.z,arms:i ? undefined : 232,loop:[0,0,65,180,180,240][i],name:' ',wide:0,stubs:!i ? { κ:0,π:75 } : far ? { κ:75,π:0 } : i === 5 ? { κ:225,π:180 } : { κ:90,π:180 } };
  });
  const lamp = projector(group); lamp(null);
  const key = game.writing({ on:group,at:{ x:-1.85,y:.019,z:-2.54 },face:'up',w:7.94,h:.62,ink,text:KEY });
  key.show(false);
  const floor = Object.create(game,{ sound:{ value:sound } });
  const D = await createDiscs(floor,{ id:'station',places,alphabet:['κ','π'],face:Math.PI,r:1.1,near:true,start:'p0' },{
    passes:false,post:null,y:.012,yours:{ start:true,finals:true },says:SAYS,see:[at(-5.9,RAIL),at(6.1,RAIL),{ ...at(1.15,-4.5),up:2.3 }],
    on:{ take,lay() { for (const id of lost(D.machine)) D.sink(id); changed(true); },start:() => changed(),final:() => changed(),drop }
  },rest);
  /* The floor writes its own world coordinates even though our parent has already moved. */
  const origin = at(0,0);
  D.group.position.set(-origin.x,0,-origin.z); group.add(D.group); D.group.visible = false;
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
    if (guide.visible) D.lamp('p0');
    D.hint(null); D.may(null); D.blame(null);
    if (!idle()) return;
    run.reset();
    if (step === 'edit') fault = astray(D.machine,word);
    if (fault) D.blame(fault);
    if (due()) D.may({ arrows:[due()] });
    if (name === 'box') D.may({ arrows:true,centre:'final',to:D.laid });
    if (name === 'start') D.may({ centre:'start',to:['p0'] });
  }
  function take({ from,letter,was }) {
    saved = { from,letter,was,lit:D.lit };
    D.may({ to:null }); hold(true); stock.hide();
    if (fault) { D.lamp(from); lamp(yard.all[fault.i]); top.lamp(null); }
  }
  function drop() {
    const { from,letter,was,lit } = saved;
    if (was) D.wire([[from,letter,was]]);
    if (fault) { D.blame(fault); D.lamp(lit); lamp(null); top.lamp(green); }
    hold(false);
  }
  function dark() { lamp(null); D.lamp(null); top.lamp(null); stock.hide(); }
  function reveal(yes) {
    /* p0 was built up. Only the five places built down have a spring to raise them after a sink. */
    key.show(yes); D.group.visible = yes; if (!yes) guide.visible = false;
  }
  function clear() {
    D.clear(); seen.length = 0; shown.clear(); order = []; open = finished = finale = false; word = ''; tour = -1;
    reveal(false);
  }
  function begin() {
    dark(); demo = false; announced = null;
    if (open) stock.restore(order); else yard.set(word,undefined,true);
    intro = !D.start && !D.machine.moves.length;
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
    D.drop(); dark(); D.hurry(); D.may(null); D.hint(null); D.blame(null); D.wake(false); D.update(0,game.time,hero);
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
    run.fastFor(!demo && (tour >= 0 || shown.has(word)));
    top.lamp(null); D.lamp(D.start); shine(0);
  }
  function load(w,line) {
    call(''); announced = line; word = w; dark(); run.fastFor(tour >= 0 || shown.has(w));
    stage('pack'); run.pack(true);
  }
  function changed(laid = false) {
    hold(false); call(''); top.lamp(null); stock.hide();
    if (!D.start) { dark(); stage('start'); return; }
    if (laid && due()) {
      run.fastFor(shown.has(word));
      return shine(fault?.i ?? i);
    }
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
    green = D.finals.includes(D.lit); right = green === admits(word); shown.add(word);
    lamp(null); top.lamp(green); sound('signal'); stage('lamp');
  }
  function comment() {
    if (demo) return;
    sound(right ? 'right' : 'wrong');
    if (!right) s.tell(green ? CALL.green : word ? CALL.red : CALL.first);
  }
  function show(w) {
    if (step !== 'box' || D.held) return;
    order = stock.order();
    if (w === undefined) { stage('couple'); return; }
    demo = true; word = w; read();
  }
  function finish() {
    stage('end'); run.reset();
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
      if (++tour < FOUR.length) return load(FOUR[tour]);
      finished = finale = true; tour = -1; finish(); s.win(); return;
    }
    if (!seen.includes(word)) seen.push(word);
    const pending = next(D.machine,seen);
    if (pending.word === undefined) tour = 0;
    load(pending.word ?? FOUR[0],pending.line);
  }
  function update(dt,time) {
    dt *= run.speed; t += dt;
    if (guide.visible) guide.position.y = .036 * (1 + Math.sin(time * 5));
    if (idle() && !D.held) {
      const q = step === 'box' ? D.over : target();
      D.hint({ state:q, ...fault, socket:due() });
    } else D.hint(null);
    D.update(dt,time,hero);
    if (step === 'come' && !maker.walking) {
      stage('talk');
      s.tell(s.won[1] ? [CALL.think,...CALL.draw] : CALL.alone,text => {
        if (text === CALL.think) return;
        const circle = text !== CALL.alone[0];
        top.lamp(text === CALL.draw[0] || !circle ? 'both' : null);
        s.pointAt(circle && text !== CALL.draw[0] ? first : at(1.15,-4.5));
        if (circle && !D.group.visible) { reveal(true); D.hint({ state:'p0' }); sound('pencil'); }
      });
    } else if (step === 'talk') {
      top.lamp(null); s.comes(); intro = false; stage('start');
    } else if (step === 'present') read();
    else if (step === 'read' && t >= .38) {
      if (i) roll(); else if (word) shine(1); else verdict();
    } else if (step === 'read-next' && t >= .17) {
      if (i < word.length) shine(i + 1); else verdict();
    } else if (step === 'lamp' && t >= .78) {
      if (green || !right && word) { run.start(!green); stage('in'); }
      else { comment(); complete(); }
    } else if (step === 'in') {
      run.tick(dt,4,.9);
      if (run.phase === 'landed') { comment(); stage('there'); }
    } else if (step === 'there' && (!right || t > .56)) { run.out(); stage('out'); }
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
    return { yaw:Math.PI,pitch:1.55,reach:w < h ? 12.45 : 14.76,across:w < h ? 11.6 : 13.7,up:.32,about:{ ...at(w < h ? -.25 : 0,w < h ? .93 : -.38),k:1 } };
  }
  return {
    drawing:true,D,during:(dt,time) => D.update(dt,time,hero),start:begin,clear,enter,leave,update,view,goal,automatic,drop:() => D.drop(),talk:() => open ? [] : s.played() ? CALL.circle : CALL.without,
    get step() { return step; },get intro() { return intro; },get ending() { return ['end','unpack','open'].includes(step); },get box() { return open; },get word() { return word; },get i() { return i; },get tour() { return tour; },get green() { return green; },
    get spots() { return [remove,...D.spots,...(D.held || intro ? [] : step === 'box' ? [stock.action] : [run.guard])]; },get solids() { return D.solids; }
  };
}

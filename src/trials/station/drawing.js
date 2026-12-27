/* The signal reads the player's own drawing, one wagon at a time. A missing arrow pauses that very reading.
   A wrong lamp first shows what it would do to the passengers, then gives the whole drawing back to the player. */
import * as THREE from 'three';
import { createDiscs } from '../../courses/k25/land/discs.js';
import { admits, centre, RAIL } from './line.js';
import { FOUR, broken, destination, lost, next } from './reader.js';
import { ink, rim } from './wood.js';
import { CALL, KEY, SAYS, TASK } from './words.js';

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
  let step, word, seen, t, i, green, right, tour, finished, letters, resume, leaving, serial = 0, intro;
  /* The two rows of ENTRY, scaled about their middle. Importing the whole plain's layout here splits the shipped game into extra downloads. */
  const places = [-5.51,-1.01,3.49,-3.49,1.01,5.51].map((x,i) => {
    const far = i < 3, p = at(x * 1.1 / 1.4,2.2 + (far ? -2 : 2) * 1.1 / 1.4);
    return { id:'p' + i,x:p.x,y:p.z,loop:far ? 0 : 180,name:' ',wide:0,stubs:!i ? { κ:0,π:75 } : far ? { κ:75,π:0 } : { κ:90,π:180 } };
  });
  const lamp = projector(group); lamp(null);
  const key = game.writing({ on:group,at:{ x:-1.95,y:.019,z:-2.65 },face:'up',w:6.85,h:.49,ink,text:KEY });
  key.show(false);
  const floor = Object.create(game,{ sound:{ value:sound } });
  const D = await createDiscs(floor,{ id:'station',places,alphabet:['κ','π'],face:Math.PI,r:1.1,near:true,start:'p0' },{
    passes:false,post:null,y:.012,yours:{ start:true,finals:true },says:SAYS,see:[at(-5.9,RAIL),at(6.1,RAIL),{ ...at(1.15,-4.5),up:2.3 }],
    on:{ take() { D.may({ to:null }); hold(true); }, lay:changed, start:changed, final:changed, drop() { if (!leaving) changed(); } }
  },rest);
  /* The floor writes its own world coordinates even though our parent has already moved. */
  const origin = at(0,0);
  D.group.position.set(-origin.x,0,-origin.z); group.add(D.group); D.group.visible = false;
  D.show({ names:false },{ now:true });
  for (const spot of D.spots) if (typeof spot.title === 'function') {
    const title = spot.title;
    spot.title = () => title().replace(/ ·\s*$/,'');
  }
  /* The centre changes the ring. The painted > itself remains a separate handle, also when the drawing is done. */
  const mark = () => D.plan.world(...D.plan.mark(D.start || 'p0').pts[1]);
  const remove = { id:'station-mark',get x() { return mark().x; },get z() { return mark().z; },reach:.52,round:.52,
    ...SAYS.mark({ what:'start',there:true }),when:() => !!D.start && !D.held && ['edit','won'].includes(step),do:() => D.put('start',D.start) };
  const point = q => D.where({ state:q }), first = point('p0');
  const idle = () => ['start','stuck','edit','won'].includes(step);
  const automatic = () => !idle() && !['come','talk'].includes(step);
  function stage(name) {
    step = name; t = 0;
    D.hint(null); D.may(null);
    if (idle()) { run.reset(); }
    if (name === 'start') { D.may({ centre:'start',to:D.laid }); D.hint({ state:D.laid[0] }); }
    if (name === 'stuck') {
      const socket = [D.lit,word[i - 1]];
      D.may({ arrows:[socket] }); D.hint({ socket });
    }
    if (name === 'edit' || name === 'won') D.may({ arrows:true,centre:'final',to:D.laid });
  }
  function begin() {
    leaving = false; seen = []; tour = -1; word = ''; finished = letters = resume = false; intro = 0;
    D.clear(); D.lamp(null); D.sink('p0'); D.group.visible = true; D.wake(true);
    yard.set(''); stage('come');
  }
  function approach() {
    const p = s.pos(), q = at(Math.min(5.2,p.x + 1.45),Math.max(-2.2,Math.min(4.8,p.z)));
    maker.walk(q.x,q.z,{ run:true }); maker.look('hero');
  }
  function draw() {
    maker.face(first.x,first.z); maker.look(first); maker.pose('point'); D.raise('p0',' '); sound('pencil'); stage('pencil');
  }
  function away() {
    maker.pose('idle'); const p = at(2,-4.7); maker.walk(p.x,p.z,{ run:true }); maker.look('hero');
  }
  function shine(n) {
    i = n; lamp(yard.all[i]);
    sound(!i ? 'whistle' : word[i - 1] === 'κ' ? 'wagon-b' : 'wagon-a',{ gain:.65 });
    stage('read');
  }
  function read() {
    top.lamp(null); D.lamp(D.start); shine(0);
  }
  function load(w) {
    word = w; lamp(null); D.lamp(null); top.lamp(null); stage('pack'); run.pack(true);
  }
  function prune() {
    if (D.start) for (const id of lost(D.machine)) D.sink(id);
  }
  function changed() {
    if (leaving) return;
    hold(false);
    if (!D.start) { D.lamp(null); lamp(null); top.lamp(null); stage('start'); return; }
    prune();
    if (step === 'stuck' && D.lit && destination(D.machine,D.lit,word[i - 1])) return shine(i);
    if (finished) {
      const w = broken(D.machine);
      if (w === undefined) { stage('won'); return; }
      call(CALL.before); if (w !== word) return load(w);
    }
    read();
  }
  /* The floor ends a roll by a promise. A leave, restart or switch of game owns the lantern from then on. */
  function roll() {
    const ticket = ++serial, letter = word[i - 1];
    stage('rolling');
    D.roll(letter).then(q => {
      if (ticket !== serial || leaving) return;
      if (q) stage('read-next');
      else if (!letters) {
        letters = true; maker.look(at(-1.95,-2.65)); maker.pose('point');
        key.fade(0); key.show(true); sound('pencil'); stage('key');
      }
      else stage('stuck');
    });
  }
  function verdict() {
    green = D.finals.includes(D.lit); right = green === admits(word);
    lamp(null); top.lamp(green); sound('signal'); stage('lamp');
  }
  function comment() {
    sound(right ? 'right' : 'wrong');
    if (!right) call(green ? CALL.green : word ? CALL.red : CALL.first);
  }
  function complete() {
    if (!right) { stage('edit'); return; }
    if (finished) {
      const w = broken(D.machine);
      if (w === undefined) { call(CALL.end); stage('won'); return; }
      call(CALL.before); return load(w);
    }
    if (tour >= 0) {
      if (++tour < FOUR.length) return load(FOUR[tour]);
      finished = true; tour = -1; stage('won'); call(CALL.end); s.win(); return;
    }
    if (!seen.includes(word)) seen.push(word);
    const pending = next(D.machine,seen);
    if (pending.line) call(pending.line);
    if (pending.word === undefined) tour = 0;
    load(pending.word ?? FOUR[0]);
  }
  function update(dt,time) {
    dt *= run.speed; t += dt;
    D.update(dt,time,hero);
    if (step === 'come') {
      if (Math.hypot(maker.x - hero.x,maker.z - hero.z) < 3 || t > 5) { stage('talk'); game.say({ who:maker,text:CALL.think }); }
    } else if (step === 'talk' && !game.ui.saying) {
      if (!intro++) game.say({ who:maker,text:CALL.draw });
      else { maker.walk(first.x,first.z + .85,{ run:true }); stage('walk'); }
    } else if (step === 'walk' && (!maker.walking || t > 5)) draw();
    else if (step === 'pencil' && t > .58) { away(); stage('start'); }
    else if (step === 'read' && t >= .38) {
      if (i) roll(); else if (word) shine(1); else verdict();
    } else if (step === 'read-next' && t >= .17) {
      if (i < word.length) shine(i + 1); else verdict();
    } else if (step === 'key') {
      key.fade(Math.min(1,t / .52));
      if (t >= .52) { maker.look('hero'); maker.pose('idle'); stage('stuck'); }
    }
    else if (step === 'lamp' && t >= .78) {
      if (green || !right && word) { run.start(!green); stage('in'); }
      else { comment(); complete(); }
    } else if (step === 'in') {
      run.tick(dt,4,.9);
      if (run.phase === 'landed') { comment(); stage('there'); }
    } else if (step === 'there' && t > (right ? .56 : 1.48)) { run.out(); stage('out'); }
    else if (step === 'out') {
      run.tick(dt,4,.9);
      if (run.phase === 'done') { maker.pose('idle'); complete(); }
    } else if (step === 'pack' || step === 'set') {
      run.tick(dt);
      if (run.phase === 'done') {
        if (step === 'pack') { yard.set(word); run.pack(false); stage('set'); }
        else read();
      }
    }
  }
  function enter() {
    leaving = false; D.group.visible = true; key.show(letters);
    if (!resume && step === 'come') return approach();
    if (resume) {
      resume = false;
      if (!D.laid.length) { stage('come'); approach(); return; }
      if (!D.start) stage('start'); else read();
    }
  }
  function leave() {
    leaving = resume = true; ++serial;
    if (step === 'talk') game.ui.hush();
    D.drop(); prune(); hold(false); D.hurry(); D.lamp(null); lamp(null); top.lamp(null);
    key.show(false); key.fade(1); D.group.visible = false; yard.set(word);
  }
  function goal() {
    if (D.held) return { text:TASK.arrow };
    if (step === 'start' || !D.start) return { text:TASK.start,at:point(D.laid[0] || 'p0') };
    if (step === 'stuck') return { text:TASK[word[i - 1]],at:point(D.lit) };
    if (step === 'edit') return { text:!word && !seen.length ? TASK.double : TASK.fix(admits(word)),at:point(D.lit) };
    if (step === 'won') return { text:CALL.end };
    return { text:TASK.watch };
  }
  function view(w,h) {
    if (['in','there','out'].includes(step)) return s.track(w,h,true);
    /* A phone on its side has very few lines below the task. Look nearly straight down and keep the near row above the thumbs. */
    if (w >= h && h < 485) {
      const south = s.pos().z > 3.95;
      return { ...D.frame,pitch:1.47,reach:10.64,across:13,up:.27,about:{ ...at(0,south ? 1.85 : -.54),k:1 } };
    }
    if (w >= h) return D.frame;
    /* At 390 px the full 12 m line alone would leave 23 px per vehicle. Crop the end blocks while reading. */
    return { ...D.frame,pitch:1.49,reach:12.08,across:11.16,up:.32,about:{ ...at(hero.x - origin.x > 5.18 ? .94 : -.04,.38),k:1 } };
  }
  return {
    drawing:true,D,start:begin,enter,leave,update,view,goal,automatic,drop:() => D.drop(),talk:() => [CALL.missing,CALL.edit],
    get step() { return step; },get word() { return word; },get i() { return i; },get tour() { return tour; },get green() { return green; },
    spots:[remove,...D.spots,run.guard],get solids() { return D.solids; }
  };
}

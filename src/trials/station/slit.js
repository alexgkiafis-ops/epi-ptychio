/* The pigeon is the signal. There is no clock after the last wagon. An answer is dated by the last piece to arrive in the slit, even between two steps. */
import { centre, RAIL } from './line.js';
import { ease, unit } from './station.js';
import { brass, ink, milk, oak, red, solid, teal, wood, yellow } from './wood.js';
import { CALL, HAND, LAMPS, TASK } from './words.js';

import { ROUNDS, answer } from './judge.js';
const X = 1.05, Z = -1.95, STEP = 1.6, ROLL = .45, START = .84;
function stage({ game,group,at }) {
  const boards = [], solids = [], tiles = [], b = wood();
  for (const [a,c] of [[-3.35,.65],[1.45,6.3]]) {
    const x = (a + c) / 2, w = c - a, side = wood();
    side.bar(0,.65,0,w,1.3,.096,oak);
    for (const y of [.08,1.22]) side.bar(0,y,.054,w,.115,.045,brass);
    for (const d of [-1,1]) {
      side.bar(d * (w / 2 - .05),.65,.057,.1,1.3,.05,ink);
      for (const h of [.14,1.16]) side.turn(d * (w / 2 - .16),h,.08,[[0,.03],[.025,.03]],milk,Math.PI / 2);
    }
    const board = side.build(group,x,0,-3.05); board.visible = false; boards.push(board); solids.push(solid(at,x,-3.05,w,.17,1.3));
  }
  for (const sign of [-1,1]) {
    const x = X + sign * .154;
    b.turn(x,.02,Z + .05,[[0,.092,.14],[.012,.092,.14]],yellow);
    for (const d of [-1,0,1]) b.bar(x + d * .08,.03,Z - .122,.052,.016,.23,yellow,-d * .42);
  }
  const feet = b.build(group); feet.visible = false;
  for (const [i,text] of LAMPS.entries()) {
    const t = wood();
    t.turn(0,0,0,[[-.072,.45],[0,.45],[.014,.422]],ink,0,0,28);
    t.turn(0,.014,0,[[0,.42],[.012,.42]],i ? red : teal,0,0,28);
    const tile = t.build(group,i * 2.1,0,Z);
    game.writing({ on:tile,at:{ x:0,y:.032,z:0 },w:.74,h:.31,face:'up',text,ink:milk });
    tile.visible = false; tiles.push(tile);
  }
  function paint(up, live, choice) {
    feet.visible = up >= 0;
    for (const b of boards) { b.visible = up > 0; b.position.y = -1.3 * (1 - ease(up)); }
    tiles.forEach((g,i) => {
      g.visible = feet.visible; g.position.y = .012 + .04 * live;
      g.children[0].material.color.set(live || choice === i ? '#ffffff' : '#978a7f');
    });
  }
  return { paint,solids };
}
export function slit(s) {
  const { at,game,top,call,sound,yard,run,pos } = s, { paint,solids } = stage(s), feet = at(X,Z);
  /* The eye is high enough to see over the wood. Cut the moving pieces at the two edges of the slot, too. */
  const aperture = { value:100 };
  function mask(car) {
    car.traverse(o => {
      const m = o.material;
      if (!m || m.userData.slot) return;
      m.userData.slot = true;
      const compile = m.onBeforeCompile;
      m.onBeforeCompile = (shader,renderer) => {
        compile(shader,renderer);
        shader.uniforms.slot = aperture;
        shader.vertexShader = 'varying float railX;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nrailX = (modelMatrix * vec4(transformed,1.)).x;');
        shader.fragmentShader = 'varying float railX; uniform float slot;\n' + shader.fragmentShader.replace('void main() {', 'void main() { if (abs(railX - ' + feet.x.toFixed(5) + ') > slot) discard;');
      };
      m.customProgramCacheKey = () => 'station-slit'; m.needsUpdate = true;
    });
  }
  let played = false, i,step,t,up,shown,result,pick,live,behind,walk,first;
  const seen = new Set();
  const dist = x => Math.hypot(pos().x - x,pos().z - Z);
  function close() {
    aperture.value = 100;
    for (const v of yard.all) { v.car.visible = false; v.car.scale.setScalar(1); }
    top.lamp(null); run.reset(); shown = -1; t = live = 0; pick = null; walk = null; step = 'ready';
  }
  function start(pack) {
    first = true; seen.clear(); up = i = live = 0; behind = false;
    if (pack) { step = 'clear'; pick = walk = null; run.pack(true); }
    else close();
  }
  function begin() {
    run.reset(); shown = -1; step = first ? 'lesson' : 'pass'; t = 0; walk = null; call('');
    yard.set(ROUNDS[i],1.49,true);
    aperture.value = .4;
    for (const v of yard.all) { mask(v.car); v.car.visible = false; }
    game.hero.face(feet.x,feet.z - 1);
  }
  function choose(n) {
    run.fastFor(seen.has(i)); seen.add(i); call(''); step = 'show'; pick = n;
    /* The nose of the last wagon appears before the click that counts it. */
    result = answer(i,n === 0,shown,yard.all.at(-1).car.visible); t = 0; walk = null;
    top.lamp(!n); sound('plate'); sound('signal'); sound('gate');
    for (const v of yard.all) v.car.visible = true;
  }
  function pass(dt) {
    if (t >= .38) {
      for (const j of [0,1]) if (dist(j * 2.1) <= .45) return choose(j);
    }
    if (dist(X) > .9) { for (const delay of [0,.105,.21]) sound('tock',{ delay }); close(); return; }
    t += dt;
    if (t < START) { game.hero.face(feet.x,feet.z - 1); return; }
    const time = t - START, n = Math.min(yard.all.length,Math.floor(time / STEP)), k = n === yard.all.length && time > n * STEP + ROLL ? 1 : unit((time - n * STEP) / ROLL);
    const first = 1.49 - .8 * (n + ease(k));
    for (const [j,v] of yard.all.entries()) {
      v.x = first + .8 * j;
      v.car.visible = Math.abs(centre(v) - X) < .76;
    }
    yard.tick(0,1,false);
    if (k === 1 && n !== shown) {
      shown = n;
      if (!n) { played = true; sound('switch'); }
      if (yard.all[n]) sound(!n ? 'whistle' : yard.all[n].kind === 'κ' ? 'wagon-b' : 'wagon-a',{ gain:.65 });
    }
  }
  function update(dt) {
    const { x,z } = pos();
    if (step === 'clear') {
      run.tick(dt * run.speed);
      if (run.phase === 'done') { close(); s.handBack(); }
    } else if (step === 'ready') {
      if (up < 1 && (Math.abs(z + 3.05) > .46 || x < -3.76 || x > 6.72)) {
        if (!up) sound('gate');
        up = unit(up + dt * 2);
      }
      if (z < -3.38 && !behind) call(CALL.behind);
      if (z >= -3.38 && behind) call('');
      behind = z < -3.38;
      if (up === 1 && dist(X) <= .45) begin();
    } else if (step === 'lesson') {
      /* Let the lens arrive at the slit before he points. The clock of the engine starts after the last page. */
      if (!first) { yard.all.at(-1).car.visible = false; top.lamp(null); step = 'pass'; t = 0; }
      else if ((t += dt) >= .64 && !s.maker.walking) {
        first = false;
        s.tell(CALL.light,text => {
          const signal = text === CALL.light[0];
          top.lamp(signal ? 'both' : null);
          /* Show the actual tail light before the train starts. */
          const tail = yard.all.at(-1);
          if (text === CALL.light[2]) {
            tail.car.visible = true; tail.x = X - .36; yard.tick(0,1,false);
          }
          const p = signal ? at(1.15,-4.5) : at(X,-3.05);
          s.pointAt(p);
        });
      }
    } else if (step === 'pass') pass(dt);
    else if (step === 'show') {
      dt *= run.speed; t += dt; up = unit(1 - t * 2);
      aperture.value = .4 + 8 * ease(1 - up);
      if (!run.phase && t >= .9) run.start(true);
      run.tick(dt,2.5,1.35);
      if (run.phase === 'landed') {
        step = 'line'; t = 0; sound(result.pass ? 'right' : 'wrong');
        s.tell(result.line,result.line === CALL.early ? (_,page) => {
          if (page === 1) s.pointAt(at(centre(yard.all.at(-1)),RAIL));
        } : null);
      }
    } else if (step === 'line') { run.pack(true); step = 'pack'; }
    else if (step === 'pack') {
      run.tick(dt * run.speed);
      if (run.phase === 'done') {
        i = result.next; close(); s.handBack();
        if (i === ROUNDS.length) { step = 'won'; s.win(); }
      }
    }
    live = unit(live + (step === 'pass' && t >= .38 ? 1 : -1) * dt * 6);
    paint(up,live,pick);
  }
  const go = x => { walk = x; };
  const spots = [
    { ...feet,id:'station-stand',verb:HAND.stand,title:HAND.at,round:1.55,reach:1.55,when:() => step === 'ready',do:() => go(X) },
    { ...feet,id:'station-again',verb:HAND.again,title:'',round:1,reach:1,when:() => step === 'pass' && shown === yard.all.length,
      do() { for (const delay of [0,.105,.21]) sound('tock',{ delay }); begin(); } },run.guard
  ];
  return {
    start,update,spots,get played() { return played; },get step() { return step; },get shown() { return shown; },get round() { return i; },get up() { return up; },
    get solids() { return up > 0 ? solids : []; },
    automatic:() => ['clear','show','line','pack'].includes(step),
    drive(m,w) {
      if (w.x || w.z) walk = null;
      if (step === 'pass' && t < START && !w.x && !w.z && dist(X) > .035) return { ...w,x:(X - pos().x) * 2,z:(Z - pos().z) * 2 };
      if (walk === null) return w;
      const d = dist(walk);
      if (d < .22) { walk = null; return w; }
      return { ...w,x:(walk - pos().x) / d,z:(Z - pos().z) / d };
    },
    pointed(x,z) {
      if (step === 'pass' && t >= .38 && Math.abs(z - Z) < .74 && Math.abs(x - X) > .43) return { points:[],spots:[],along:() => go(x < X ? 0 : 2.1) };
      if (step === 'pass' && shown === yard.all.length) return null;
      if (step === 'ready' && Math.hypot(x - X,z - Z) < .67) return { ...feet,spots:[] };
      return { ...at(x,z),spots:[] };
    },
    view(w,h) {
      if (step !== 'pass' && step !== 'lesson') return null;
      return { from:{ ...at(w < h ? 1.41 : X,w < h ? -1.23 : -1.58),y:w < h ? 4.85 : h < 485 ? 5.97 : 5.64 },at:{ ...at(w < h ? 1.41 : X,w < h ? -3.03 : h < 485 ? -3.9 : -3.7),y:.44 },across:w < h ? 3.6 : 5 };
    },
    leave() { const won = step === 'won'; if (step === 'lesson') first = true; close(); if (won) step = 'won'; up = 1; paint(-1,0,null); },
    enter() { paint(up,live,pick); },
    talk:() => [CALL.soon],
    goal:() => step === 'lesson' ? null : step === 'ready' ? { text:first ? TASK.signal : TASK.stand,at:feet } : { text:step === 'pass' ? TASK.judge : TASK.watch }
  };
}

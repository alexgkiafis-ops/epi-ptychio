/* The wooden station. The table owns the pieces and lends the pigeon to one game at a time.
   Only the active game has a ground for fingers, a task and the use of his feet. Leaving the square gives all three back. */
import { MAKER } from '../../content/talk.js';
import { turn } from '../page.js';
import { Vector3 } from 'three';
import { button, row } from '../../ui/pieces.js';
import { CALL, HAND, MENU, PARTS, TASK } from './words.js';
import { station } from './station.js';
import { table } from './wood.js';
import { drawing } from './drawing.js';
import { passing } from './run.js';
import { slit } from './slit.js';
import { grip } from './grip.js';

export async function createTrial(ctx) {
  const { group, game, at, rest, maker } = ctx, { hero } = game, origin = at(0,0), top = table(ctx);
  await rest();
  let active, part = 0, on = false, begun = false, bubble = '', left = 0, held = false, next = 0, seen = false;
  const won = [false,false,false], sound = (name,o) => { if (on) game.sound(name,name === 'back' ? { ...o,place:true } : o); }, pos = () => ({ x:hero.x - origin.x,z:hero.z - origin.z });
  const eye = new Vector3();
  let face = 0;
  const label = game.label({ text:'',look:'speech',through:true,far:60,when:() => on && !!bubble,at:o => {
    o.x = maker.x; o.y = (maker.y || 0) + (maker.tall || 1.7) + .3; o.z = maker.z;
    /* When he stands beyond the picture or under a thumb, keep the call inside the free part of the table. */
    const { camera } = game.view, tall = innerWidth < innerHeight, short = innerHeight < 485;
    eye.set(o.x,o.y,o.z).project(camera);
    if (short || tall || Math.abs(eye.x) > .8 || eye.y > .48 || eye.y < -.65) {
      if (short && part === 1 && active.step === 'pass') eye.set(-.56,.04,.5);
      else if (short) eye.set(part === 2 ? -.74 : .22,part === 2 ? .23 : -.58,.5);
      else if (tall) eye.set(0,part === 2 ? .48 : part === 1 && active.step === 'pass' ? -.57 : -.34,.5);
      else eye.set(.49,-.56,.5);
      eye.unproject(camera);
      Object.assign(o,{ x:eye.x,y:eye.y,z:eye.z });
    }
    return o;
  } });
  function call(text) {
    bubble = text; left = Math.max(3,text.length / 15);
    if (text) { label.set?.(text); game.ui.wrote?.({ who:maker.name,voice:maker.voice,text }); }
  }
  const drop = () => active.drop?.(), back = button(HAND.let,drop,{ key:'KeyQ' });
  function hold(value) {
    /* On a phone the game takes Q out of its row and puts it over E. Give it back to the row for the next grip. */
    held = value;
    const panel = value ? row(back) : null;
    if (panel) { panel.style.marginLeft = 'auto'; panel.style.marginRight = '8vw'; }
    game.panel(panel); game.keys(value ? { KeyQ:drop } : null);
  }
  const yard = station({ ...ctx,sound });
  await rest();
  function win() { won[part] = true; sound('gate'); hero.act('cheer'); if (part < 2) next = 1.5; }
  const s = { ...ctx,yard,top,pos,call,sound,hold,win,get on() { return on; }, get bubble() { return bubble; } };
  s.track = track; s.automatic = () => active.automatic?.(); s.run = passing(s);
  const games = [grip(s),slit(s),await drawing(s)];
  const home = [[4.6,-1.4],[4.4,-4.6],[2,-4.7]];
  function comes() {
    const p = at(...home[part]);
    maker.pose('idle'); maker.walk(p.x,p.z,{ run:true }); maker.look('hero');
  }
  function begin(i, fresh = false, pack = false) {
    if (!games[i]) return;
    active?.leave(); s.run.reset(); next = 0; part = i; active = games[i]; call(''); top.lamp(null); active.start(won[i] && !fresh,pack);
    if (on) { comes(); active.enter?.(); }
  }
  begin(0,true);
  const blocks = PARTS.map((title,i) => {
    const p = at(6,5.9 - .9 * i);
    return { id:'station-' + (i + 1), ...p, about:{ ...p,r:.39,tall:.55 }, reach:.94,round:.94, title,verb:HAND.play,when:() => on && !!games[i],do:() => begin(i) };
  });
  s.byBlock = () => blocks.some(b => Math.hypot(hero.x - b.x,hero.z - b.z) <= b.reach);
  const talk = maker.spot({ id:'station-maker',when:() => on && !held && !maker.walking,do:async () => {
    call('');
    const back = await game.scene('station-help',async scene => {
      for (const text of active.talk()) await scene.say(maker,text);
      return await scene.ask(maker,MAKER.floor.ask,MAKER.floor.answers) === 0;
    },{ always:true });
    if (on && back) await turn(game,false,() => game.travel('yard'));
  } });
  const ground = { id:'station-floor',...origin, floor:true, when:() => false,ground:{ y:0,inside:() => on,pointed:(x,z) => active.pointed(x - origin.x,z - origin.z) } };
  const drive = (m,w,dt) => active.drive?.(m,w,dt) ?? w;
  function track(w,h,force) {
    const tall = w < h, near = force || pos().z < .4;
    return tall ? { yaw:-Math.PI / 2,pitch:1.4,reach:8.1,across:near ? 7.36 : 12.64,up:.26,about:{ ...at(near ? .84 : .25,near ? -3.35 : .64),k:force ? 1 : .92 } }
      : { yaw:Math.PI,pitch:near ? 1.26 : .94,reach:near ? 7.72 : 10.9,across:13.6,up:.25,about:{ ...at(0,near ? -2.5 : 1.13),k:force ? 1 : .92 } };
  }
  return {
    get solids() { return [...top.solids,...yard.solids,...(active.solids || [])]; },
    get spots() { return on ? [talk,...blocks,s.run.fast,...active.spots,...(active.drawing ? [] : [ground])] : []; },
    view(w,h) {
      const frame = active.view?.(w,h) || track(w,h);
      face = frame.yaw === -Math.PI / 2 ? Math.PI / 2 : 0;
      return frame;
    },
    enter() {
      on = begun = true; game.place.world.beforeDrive = drive; comes(); active.enter?.();
      if (!seen) { call(CALL.hello); seen = true; }
    },
    leave() { on = false; face = 0; active.leave(); hold(false); call(''); delete game.place.world.beforeDrive; hero.speed = 1; hero.jumps = true; },
    update(dt,time) {
      /* Turn the signal with the view down the line. */
      top.head.rotation.y += (face - top.head.rotation.y) * (1 - Math.exp(-dt * 9));
      if (!on) return;
      if (bubble && (left -= dt) <= 0) call('');
      if (next && (next -= dt) <= 0) { next = 0; begin(part + 1,false,part === 0); }
      if (!game.stage.holds) active.update(dt,time);
    },
    goal() {
      const task = active.goal(), missing = won.indexOf(false);
      if (missing >= 0 && (active.free || active.step === 'won')) task.at = blocks[missing];
      return { ...task,want:TASK.want[part],parts:PARTS.map((text,i) => ({ text,done:won[i] })) };
    },
    won:() => won, begun:() => begun && MENU, restart() { begin(0,true); seen = false; },
    probe:{ yard,get part() { return part + 1; },get play() { return active; },get bubble() { return bubble; },pos }
  };
}

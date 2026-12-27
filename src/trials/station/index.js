/* The wooden station. The table owns the pieces and lends the pigeon to one game at a time.
   Only the active game has a ground for fingers, a task and the use of his feet. Leaving the square gives all three back. */
import { MAKER } from '../../content/talk.js';
import { turn } from '../page.js';
import { Vector3 } from 'three';
import { button, row } from '../../ui/pieces.js';
import { CALL, HAND, MENU, PARTS, TASK } from './words.js';
import { station } from './station.js';
import { blockX, blockZ, table } from './wood.js';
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
  let face = 0, lastCall, cool = 0, heldScene = false;
  /* Remember the physical press as well as the pause. The input layer ignores keyboard repeats,
     but a held speed key should not even offer the next act until the finger comes up. */
  let down = false, speeding = false;
  function press(e) { if (e.code === 'KeyE') down = true; }
  function release(e) { if (!e || e.type === 'blur' || e.code === 'KeyE') down = speeding = false; }
  function listen(on) {
    const event = on ? 'addEventListener' : 'removeEventListener';
    for (const [k,f] of [['keydown',press],['keyup',release],['blur',release]]) globalThis[event]?.(k,f,true);
    release();
  }
  const handBack = () => { cool = .7; };
  const label = game.label({ text:'',look:'speech',through:true,far:60,when:() => on && !!bubble,at:o => {
    o.x = maker.x; o.y = (maker.y || 0) + (maker.tall || 1.7) + .3; o.z = maker.z;
    /* The pointer always stays on him. Above the track the words hang below his chin instead. */
    eye.set(o.x,o.y,o.z).project(game.view.camera);
    const down = eye.y > (innerWidth < innerHeight ? .69 : .46) || innerHeight < 485 && eye.y > .17;
    label.look?.(down ? 'speech down' : 'speech');
    if (eye.y < -.76 || eye.y > .91 || Math.abs(eye.x) > .9) return null;
    if (down) o.y -= .55;
    /* On a narrow screen allow the tail to touch the side of his head. */
    if (innerWidth < innerHeight) {
      eye.x = Math.max(-.4,Math.min(.4,eye.x)); eye.unproject(game.view.camera);
      const dx = eye.x - o.x, dz = eye.z - o.z;
      if (Math.hypot(dx,dz) > .84) return null;
      o.x += dx; o.z += dz;
    }
    return o;
  } });
  function call(text) {
    bubble = text; left = Math.max(4,text.length / 11);
    if (text) { lastCall = text; label.set?.(text); game.ui.wrote?.({ who:maker.name,voice:maker.voice,text }); }
  }
  const drop = () => active.drop?.(), back = button(HAND.let,drop,{ key:'KeyQ' });
  function hold(value) {
    /* On a phone the game takes Q out of its row and puts it over E. Give it back to the row for the next arrow. */
    held = value;
    const panel = value ? row(back) : null;
    if (panel) { panel.style.marginLeft = 'auto'; panel.style.marginRight = '8vw'; }
    game.panel(panel); game.keys(value ? { KeyQ:drop } : null);
  }
  const yard = station({ ...ctx,sound });
  await rest();
  function win() { won[part] = true; sound('gate'); hero.act('cheer'); if (part < 2) next = 1.5; }
  const s = { ...ctx,yard,top,pos,call,sound,hold,win,won,handBack,comes,get lastCall() { return lastCall; },get on() { return on; }, get bubble() { return bubble; } };
  s.faster = () => { speeding = down; }; s.box = () => active.box; s.automatic = () => active.automatic?.(); s.run = passing(s);
  const home = [[.42,-2.14],[2.05,-4.48],[2.07,-5.34]];
  function comes() {
    const p = at(...home[part]);
    maker.pose('idle'); maker.walk(p.x,p.z,{ run:true }); maker.look('hero');
  }
  function begin(i, pack = false) {
    if (!games[i]) return;
    active?.leave(true); s.run.reset(); next = cool = 0; part = i; active = games[i];
    call(''); top.mark(part); top.lamp(null); active.start(pack);
    if (on) { comes(); active.enter?.(); }
  }

  const blocks = PARTS.map((title,i) => {
    const p = at(blockX(i),blockZ);
    return { id:'station-' + (i + 1), ...p, about:{ ...p,r:.39,tall:.55 }, reach:.94,round:.94, title,verb:HAND.play,when:() => on && i !== part && !held && !active.hand && !next,do:() => begin(i) };
  });
  s.byBlock = () => blocks.some(b => b.when() && Math.hypot(hero.x - b.x,hero.z - b.z) <= b.reach);
  const games = [grip(s),slit(s),await drawing(s)]; begin(0);
  const quietNow = () => cool > 0 || speeding || next || active.ending;
  const talk = maker.spot({ id:'station-maker',when:() => on && !quietNow() && !held && !active.hand && !maker.walking && !active.intro && !game.ui.saying,do:async () => {
    call('');
    const back = await game.scene('station-help',async scene => {
      for (const text of active.talk()) await scene.say(maker,text);
      return await scene.ask(maker,MAKER.floor.ask,MAKER.floor.answers) === 0;
    },{ always:true });
    if (on && back) await turn(game,false,() => game.travel('yard'));
  } });
  const ground = { id:'station-floor',...origin, floor:true, when:() => false,ground:{ y:0,inside:() => on,pointed:(x,z) => active.pointed(x - origin.x,z - origin.z) } };
  /* Keep the same ground through a handover. A queued finger must not acquire the new meaning of E. */
  const quiet = { ...ground, ground:{ ...ground.ground, pointed:() => ({ points:null }) } };
  const drive = (m,w,dt) => active.drive?.(m,w,dt) ?? w;
  function track(w,h) {
    /* From block 2 the speaker is beyond the rails. Leave room on his side until the player comes closer. */
    const tall = w < h, near = pos().z < .4, slit = part === 1;
    return tall ? { yaw:-Math.PI / 2,pitch:1.4,reach:8.1,across:near ? 7.36 : slit ? 15.9 : 13.6,up:.26,about:{ ...at(near ? .84 : .25,near ? -3.35 : slit ? -1.3 : .08),k:near ? .92 : 1 } }
      : { yaw:Math.PI,pitch:near ? 1.26 : .94,reach:near ? 7.72 : 10.9,across:13.6,up:.25,about:{ ...at(0,near ? -2.5 : 1.13),k:.92 } };
  }
  return {
    get solids() { return [...top.solids,...yard.solids,...(active.solids || [])]; },
    get spots() {
      if (!on) return [];
      if (quietNow()) return [talk,quiet];
      return [talk,...blocks,s.run.fast,...active.spots,...(active.drawing ? [] : [ground])];
    },
    view(w,h) {
      const frame = active.view?.(w,h) || track(w,h);
      face = frame.yaw === -Math.PI / 2 ? Math.PI / 2 : 0;
      return frame;
    },
    enter() {
      on = begun = true; listen(true); game.place.world.beforeDrive = drive; comes(); active.enter?.();
    },
    leave() { if (!on) return; on = false; listen(false); face = 0; active.leave(); hold(false); call(''); delete game.place.world.beforeDrive; hero.speed = 1; hero.jumps = true; },
    update(dt,time) {
      /* Turn the signal with the view down the line. */
      top.head.rotation.y += (face - top.head.rotation.y) * (1 - Math.exp(-dt * 9));
      if (!on) return;
      if (game.stage.holds) { heldScene = true; return; }
      if (heldScene && held) game.keys({ KeyQ:drop });
      heldScene = false; cool = Math.max(0,cool - dt);
      if (!seen && !maker.walking) { if (!part && !bubble && active.step === 'wait') call(CALL.hello); seen = true; }
      if (bubble && (left -= dt) <= 0) call('');
      if (next && (next -= dt) <= 0) { next = 0; begin(part + 1,part === 0); }
      active.update(dt,time);
    },
    goal() {
      const task = !next && active.goal();
      if (!task) return null;
      return { ...task,want:TASK.want[part],parts:PARTS.map((text,i) => ({ text,done:won[i] })) };
    },
    won:() => won, begun:() => begun && MENU, restart() { begin(0); games[2].clear(); seen = false; lastCall = null; },
    probe:{ yard,label,get locked() { return cool > 0 || speeding; },get part() { return part + 1; },get play() { return active; },get bubble() { return bubble; },pos }
  };
}

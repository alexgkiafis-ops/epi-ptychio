/* The wooden station. The table owns the pieces and lends the pigeon to one game at a time.
   Only the active game has a ground for fingers, a task and the use of his feet. Leaving the square gives all three back. */
import { MAKER } from '../../content/talk.js';
import { turn } from '../page.js';
import { hurry } from '../hurry.js';
import { speech } from './speech.js';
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
  let active, part = 0, on = false, begun = false, held = false, next = 0, seen = false;
  const won = [false,false,false], sound = (name,o) => { if (on) game.sound(name,name === 'back' ? { ...o,place:true } : o); }, pos = () => ({ x:hero.x - origin.x,z:hero.z - origin.z });
  const voice = speech(ctx,() => part === 2), { call,tell } = voice;
  let face = 0, cool = 0, heldScene = false;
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
  /* The second choice uses the same thumb position as putting an arrow down. */
  const single = () => { if (on && !voice.speaking && !game.stage.holds) active.single?.(); };
  const keep = button(HAND.single,single,{ key:'KeyQ' });
  const drop = () => active.drop?.(), back = button(HAND.let,drop,{ key:'KeyQ' });
  function hold(value,choose = false) {
    /* On a phone the game takes Q out of its row and puts it beside E. Give it back to the row for the next arrow. */
    held = value;
    const panel = value || choose ? row(choose ? keep : back) : null;
    game.panel(panel); game.keys(value ? { KeyQ:drop } : choose ? { KeyQ:single } : null);
  }
  const yard = station({ ...ctx,sound });
  await rest();
  function win() { won[part] = true; sound('gate'); hero.act('cheer'); if (part < 2) next = part ? 1.5 : .001; }
  const s = { ...ctx,yard,top,pos,call,tell,pointAt,sound,hold,win,won,handBack,comes,get on() { return on; } };
  s.played = () => games[1].played; s.faster = () => { speeding = down; }; s.box = () => active.box; s.automatic = () => active.automatic?.(); s.run = passing(s);
  const home = [[.42,-2.14],[2.05,-4.48],[2.07,-5.34]];
  function pointAt(p) { maker.face(p.x,p.z); maker.look(p); maker.pose('point'); }
  function comes() {
    waited = 0;
    const p = at(...home[part]);
    if (first()) hurry({ view:game.view,maker,to:p,far:7,beside:[[8.4,-1],[-8.4,-1],[0,8.6],[8.4,5.6],[-8.4,5.6],[8.4,8],[-8.4,8]].map(([x,z]) => at(x,z)) });   /* nobody waits for his explanation longer than he has to */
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
  /* He speaks first, always. Whoever walked straight to the little train pushed it all the way in and never heard what it is, because he only explained it to those who waited for him
     («in the minigame he doesnt explain anything just starts playing», the user about the duel, 27/12/2026). Until he has said it nothing on the table can be taken. */
  let waited = 0, twice = false, greets = false;
  const shows = () => pointAt(at(-4.65,-4.5));
  const first = () => !part && !seen;
  const quietNow = () => first() || voice.speaking || cool > 0 || speeding || next || active.ending;
  const talk = maker.spot({ id:'station-maker',when:() => on && !quietNow() && (!held || active.talk().length) && !active.hand && !maker.walking && !active.intro && !game.ui.saying,do:async () => {
    call('');
    if (held) { game.panel(null); game.keys(null); }
    const back = await game.scene('station-help',async scene => {
      for (const text of voice.pages(active.talk())) {
        active.help?.(true);
        await scene.say(maker,text);
        active.help?.(false);
      }
      return await scene.ask(maker,MAKER.floor.ask,MAKER.floor.answers) === 0;
    },{ always:true });
    if (on && back) await turn(game,false,() => game.travel('yard'));
  } });
  const ground = { id:'station-floor',...origin, floor:true, when:() => false,ground:{ y:0,inside:() => on,pointed:(x,z) => active.pointed(x - origin.x,z - origin.z) } };
  /* Keep the same ground through a handover. A queued finger must not acquire the new meaning of E. */
  const quiet = { ...ground, ground:{ ...ground.ground, pointed:() => ({ points:null }) } };
  const drive = (m,w,dt) => voice.speaking ? { ...w,x:0,z:0,jump:false } : first() ? w : active.drive?.(m,w,dt) ?? w;
  function track(w,h) {
    /* From block 2 the speaker is beyond the rails. Leave room on his side until the player comes closer. */
    const tall = w < h, short = tall && h <= 730, slit = part === 1, near = pos().z < .4 && !(active.outside?.z > -.45);
    /* Leave the buffer below the portrait task and the last coach above the thumb. */
    const across = near ? slit ? 7.36 : short ? 10.05 : 8.84 : slit ? 15.9 : 13.6;
    return tall ? { yaw:-Math.PI / 2,pitch:1.4,reach:8.1,across,up:.26,about:{ ...at(near ? slit ? .84 : short ? 1.24 : .48 : .25,near ? -3.35 : slit ? -1.3 : .08),k:near ? .92 : 1 } }
      : { yaw:Math.PI,pitch:near ? 1.26 : .94,reach:near ? h < 485 ? 8.47 : 7.72 : 10.9,across:13.6,up:.25,about:{ ...at(0,near ? -2.5 : 1.13),k:.92 } };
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
      on = begun = true; twice = greets = false; listen(true); voice.enter(); game.place.world.beforeDrive = drive; comes(); active.enter?.();
    },
    leave() { if (!on) return; on = false; listen(false); voice.leave(); face = 0; active.leave(); hold(false); call(''); delete game.place.world.beforeDrive; hero.speed = 1; hero.jumps = true; },
    update(dt,time) {
      /* Turn the signal with the view down the line. */
      top.head.rotation.y += (face - top.head.rotation.y) * (1 - Math.exp(-dt * 9));
      if (!on) return;
      if (game.stage.holds) { heldScene = true; return; }
      if (heldScene && (held || active.step === 'pick')) hold(held,!held);
      heldScene = false; cool = Math.max(0,cool - dt);
      if (first()) {
        waited += dt;
        /* The first view may still be moving. Once the table is in sight, a distant maker gets a second chance to start just outside the picture. */
        if (maker.walking && !twice && waited >= .64) { const so = waited; twice = true; comes(); waited = so; }
        /* He begins while he is still running up, and points when he has arrived: nobody stands before a toy that he may not touch and waits. */
        if (!maker.walking || waited > 1.6) {
          seen = true; greets = maker.walking;
          tell(CALL.hello,() => { top.bright(true); if (!greets) shows(); },pos().x < 0 ? 'right' : 'left');
        }
      }
      if (greets && !maker.walking) { greets = false; if (voice.speaking) shows(); }
      if (voice.update(dt)) { active.during?.(dt,time); return; }
      if (next && (next -= dt) <= 0) { next = 0; begin(part + 1,part === 0); }
      active.update(dt,time);
    },
    goal() {
      if (first()) return { text:TASK.first };
      const task = !next && (voice.speaking ? active.ending ? null : MAKER.goals.hear : active.goal());
      if (!task) return null;
      /* The train does not run him over: it waits, and with no word about it nothing moved any more and nobody knew why. */
      const aside = s.run.waits && !voice.speaking && { text:TASK.aside,at:null };
      return { ...task,...aside,want:TASK.want[part],parts:PARTS.map((text,i) => ({ text,done:won[i] })) };
    },
    won:() => won, begun:() => begun && MENU, restart() { voice.clear(); begin(0); games[2].clear(); seen = twice = greets = false; waited = 0; },
    probe:{ yard,label:voice.label,get speaking() { return voice.speaking; },get locked() { return voice.speaking || cool > 0 || speeding; },get signal() { return top.lit; },get part() { return part + 1; },get play() { return active; },get bubble() { return voice.bubble; },pos }
  };
}

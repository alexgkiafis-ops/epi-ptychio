/* The cuckoo on the maker's paper. A call belongs to the tray in the oven when it was made. The run to the oven and
   the answer can finish even if the pigeon is already pushing to get out. Later the same glass drives the drawing.
   All the waits belong to update, including the two knocks. No timer can start a tray on another square. */
import { arrive, beat, judge, witnessed } from './rules.js';
import { drawing } from './drawing.js';
import { clock, oven, tiles } from './oven.js';
import { screen } from './screen.js';
import { AGAIN, GO, KEYS, SAY } from './words.js';
import { again } from '../again.js';
import { GOAL } from '../lines.js';

const BOARD = [-3.84, -3.86, -1.65], SILL = [-1.12, -4.13, 1.99], GUARD = [-1.29, -4.11, .38], PULL = [3.53, -3.6, 1.6];
const runs = { eyes: 3.6, show: 3, ears: 3.6, guard: 3, alone: 2.6, forever: 2.6, outside: 5 };
export async function createTrial(ctx) {
  const { game, maker, at, rest, group } = ctx, h = game.hero, solids = tiles(group, at);
  await rest(); const fire = oven(group); await rest();
  const draw = await drawing(ctx, laid, marked), { D } = draw;
  await rest(); const box = clock(group, D), ui = screen(game, maker, press), said = again(AGAIN);
  const door = { ...at(4.2, -4.46), y: 1.55 }, front = at(3.43, -4.46), chain = at(4.23, -3.36);
  const lamp = D.group.getObjectByName('rolling lantern');
  let invited = false, explained = false;
  let here = false, begun = false, eyes = false, ears = 0, won = false, rings = false, spoiled = 0, n = 2, fresh = false, change = '', undo = null;
  let mode = 'outside', phase = 'bake', elapsed = 0, span = 5, left = 5, clacks = 0, colourIn = 0, away = false, up = true, empty = false;
  let inside = false, dark = false, pushed = 0, leaving = false, idle = 0, wide = false;
  let rolling = null, gold = 0, fall = 0, markDelay = 0, firstMove = true, answer = '';
  const active = () => ['eyes', 'ears', 'show'].includes(mode);
  const design = () => ['guard', 'alone', 'forever'].includes(mode);
  const sound = (name, more) => game.sound(name, here ? more : { ...at(0, -4.8), far: 9, ...more });
  const shout = words => ui.shout(said(words));
  function say(words, look) {
    const lines = [words].flat().map(said).filter(Boolean);
    if (lines.length) ui.say(lines, look);
  }
  function stage(next) { phase = next; elapsed = 0; }
  function walk([x, z, yaw], pose, speed = 1) {
    const p = at(x, z);
    maker.look('ahead'); maker.pose(pose); maker.haste = speed;
    maker.walk(p.x, p.z, { yaw, run: true });
  }
  function stand([x, z, yaw], pose) {
    const p = at(x, z); maker.place(p.x, p.z, yaw); maker.pose(pose); maker.look('ahead');
  }
  function out() { away = true; up = false; }
  function clack() {
    clacks++; colourIn = .2; fire.flip(); box.tick(); if (active()) ui.clack();
    sound('clack', { gain: dark ? .68 : 1 });
  }
  function load() {
    clacks = colourIn = 0; away = empty = false; fire.load(n); sound('tray');
    stage('load');
  }
  /* The sand runs for the arrow about to be followed, never for the one just taken. */
  function turn() {
    const broken = !firstMove && D.lit === draw.path.last && !draw.path.to;
    span = design() && !won && (draw.walked.has(D.lit) || broken) ? 1.2 : runs[mode];
    left = span; up = true; stage('bake');
  }
  function bake() {
    turn();
    if (mode === 'guard' || mode === 'show') walk(GUARD, 'idle');
    else if (mode !== 'outside') walk(BOARD, 'write');
    if (inside) { dark = true; sound('flap'); }
  }
  function collect() {
    up = false; stage('run'); walk(SILL, 'hold', .97);
  }
  function call() {
    begun = true;
    /* Only the flips the player has already seen count. Freeze the sand as soon as the bird calls. */
    const heard = clacks;
    sound('coo'); if (inside) sound('flap'); dark = false;
    /* Record the verdict before the first frame of the run. Only the reveal waits for the tray to be on the sill. */
    answer = SAY[mode][heard];
    if (heard === 2) {
      spoiled = 0;
      if (mode === 'eyes') eyes = true;
      else if (++ears === 2) answer = SAY.two;
    } else spoiled++;
    collect();
  }
  function outside() {
    if (inside) h.place(front.x, front.z, Math.PI / 2, 0);
    inside = dark = leaving = false; h.freeze(false); pushed = 0;
  }
  function enterBox() {
    if (phase !== 'door') return;
    inside = true; h.freeze('calm'); h.fly({ ...door, y: .95 }, .4, { arc: .38 });
    stage('hop');
  }
  function exitBox(first = false) {
    outside(); out(); stage('door'); stand(SILL, 'hold');
    if (!first) { colourIn = 0; fire.show(0); }
    if (first) { invited = true; say(SAY.enter, .8); } else say(SAY.box, .8);
  }
  function more() {
    if (mode === 'eyes' && eyes) { mode = 'ears'; exitBox(true); return; }
    if (mode === 'ears' && ears >= 2) {
      outside(); introduce(); return;
    }
    if (leaving) { exitBox(); return; }
    if (mode === 'eyes' && spoiled === 2) mode = 'show';
    else if (mode === 'show') { mode = 'eyes'; stage('advice'); say(SAY.next); return; }
    else if (mode === 'ears' && [2, 3].includes(spoiled)) {
      stage('advice'); say(spoiled === 3 ? SAY.ajar : SAY.count, spoiled === 3 ? .8 : 0); return;
    }
    load();
  }

  /* Only the opening and the change from guarding to painting wind by themselves. A pull always starts a fresh tray. */
  function introduce() {
    mode = 'guard'; stage('chain'); empty = true;
    D.group.visible = true; box.light(true); sound('pencil'); say(SAY.why, .8);
  }
  function cuckoo() { box.call(); sound('flap'); sound('cuckoo', { delay: .16 }); }
  function putAway() {
    rolling = null; ui.shout(); out(); colourIn = 0; draw.restLamp(); box.hang();
  }
  function wind(first = false) {
    putAway(); draw.clear(); fresh = false; gold = clacks = 0; empty = true;
    mode = won ? 'forever' : draw.path.to ? 'alone' : 'guard';
    fall = first ? 1.6 : .8; box.wind(fall); sound('wind'); stage('wind');
  }
  function canPull() { return here && !ui.talking && !change && phase === 'edit' && !D.held && !draw.red; }
  function pull() { if (canPull()) makerWinds(); }
  function makerWinds() { ui.shout(); out(); walk(PULL, 'point', 1.3); stage('again'); }
  function arriveAtStart() {
    const start = arrive(D.machine, null, 0, false, n);
    D.lamp(start.at);
    if (start.call) { cuckoo(); say(SAY.before, .38); stage('wrong'); return; }
    /* Only now can he point to the lantern and its first circle. Keep the oven empty while he explains. */
    stage('ready');
    if (!explained) { explained = true; say([...SAY.wound, SAY.guard], .36); }
    else if (mode === 'alone') say(SAY.draw);
  }
  function roll() {
    const from = D.lit;
    rolling = arrive(D.machine, from, clacks, mode === 'guard', n);
    /* The floor seats the lantern as the roll's promise resumes. An interrupted roll must leave it on the hook. */
    D.roll('a').then(() => { if (!here || ['wind', 'edit'].includes(phase)) D.lamp(null); });
    left = span;
    if (!rolling) {
      /* Keep the same tray on the sill and the same clack pending. A hint must never hold up a repair. */
      out(); sound('stuck'); sound('pencil'); stage('cut');
      const [line, question] = SAY.stuck.map(said);
      if (question) ui.say([line, question], .55);
      else ui.shout(line);
      return;
    }
    rolling.from = from; stage('roll');
  }
  /* An earlier change may have removed the very path that got the lantern here. In that case
     wind again from the start. Putting the missing end in place can use the pending clack. */
  function changed() {
    change = ''; undo = null; fresh = false; draw.clear(); putAway(); stage('edit');
  }
  function laid({ from }) {
    if (change && !(phase === 'cut' && from === D.lit)) { changed(); return; }
    change = '';
    if (phase === 'cut') { ui.shout(); roll(); }
    else { D.lamp(null); stage('edit'); }
  }
  function marked(id, yes, x, z) {
    markDelay = .32;
    if (!yes) sound('wipe', { gain: .5 });
    else { sound('coo'); sound('pencil'); box.ripple(x, z); }
    if (change) { changed(); return; }
    if (phase !== 'ring') return;
    if (!yes) { undo = null; return; }
    if (D.lit === id) { cuckoo(); say([SAY.late, SAY.nextTray], .36); stage('next'); }
    else { undo = id; say(SAY.elsewhere, .36); }
  }
  function guarded({ call, take, wrong }) {
    if (!take) {
      if (away) { away = false; sound('tray'); stage('back'); } else turn();
      return;
    }
    out();
    if (!wrong) { shout(SAY.timely); stage(draw.path.to ? 'compare' : 'next'); return; }
    /* A loop can be wrong even with the right ring. Show the offending arrow before he names it. */
    const fault = judge(D.machine, n);
    if (call) say(SAY.soon(clacks), .42);
    else if (!fault?.blame.arrow) {
      const line = D.finals.length ? SAY.elsewhere : SAY.silent;
      say(rings ? line : [line, SAY.ring], .42); rings = true;
    }
    if (!call && !draw.path.to) stage('ring');
    else stage(witnessed(fault, clacks, n) ? 'wrong' : 'compare');
  }
  function landed() {
    const step = rolling; rolling = null; draw.walked.add(step.from);
    if (firstMove && step.from === D.start && step.at !== D.start) { firstMove = false; shout(SAY.first); }
    if (step.call) cuckoo();
    if (mode === 'guard') guarded(step);
    else if (step.take) collect();
    else turn();   /* A missed call gets the extra turn that really burns the tray. */
  }
  function wrong() {
    const fault = judge(D.machine, n);
    if (!fault) { makerWinds(); return; }
    const help = draw.fail(fault); stage('edit');
    if (help) say(help, .65);
    else if (!rings && fault.type === 'missing') { rings = true; say(SAY.ring, .5); }
  }
  function alone() {
    if (won) return;
    if (clacks !== n) {
      say(clacks < n ? SAY.soon(clacks) : SAY.coal(n)); stage('wrong'); return;
    }
    if (++gold === 2) {
      won = true; mode = 'forever'; stage('win');
      say(n === 2 ? [SAY.done, ...SAY.circles] : SAY.bread);
    } else walk(BOARD, 'write');   /* One winding, two trays. His pencil and the next tray tell the rest. */
  }
  function talkToMaker() {
    if (ui.talking || !won || n !== 2) return;
    putAway(); won = false; mode = 'guard'; n = 3; fresh = true; draw.recipe(n);
    empty = false; fire.show(0, n); sound('pencil'); stage('edit'); say(SAY.recipe, .65);
  }

  function tick(dt) {
    elapsed += dt; markDelay -= dt;
    if (up && phase !== 'roll') left -= dt;
    switch (phase) {
      case 'scorched':
        if (elapsed >= .8 && !ui.calling) { stage('start'); say(SAY.start); }
        break;
      case 'start': case 'advice': case 'win': load(); break;
      case 'hop':
        if (elapsed >= .4) { h.place(front.x, front.z, Math.PI / 2, 0); walk(SILL, 'hold'); stage('prepare'); }
        break;
      case 'prepare': if (elapsed >= 1.35 || !maker.walking) load(); break;
      case 'load': if (elapsed >= .55) bake(); break;
      case 'bake':
        if (left > 0) break;
        clack();
        if (mode === 'outside') { if (clacks === 3) { out(); stage('burn'); } else left = span; }
        else if (design()) roll();
        else if (mode === 'show') {
          colourIn = 0; fire.show(clacks, n);
          if (clacks === 1) left = span = shout(SAY.blond) || runs.show;
          else { shout(SAY.gold); collect(); }
        } else if (clacks === 3) {
          if (inside) { sound('knock'); sound('knock', { delay: .3 }); }
          spoiled++; answer = SAY[mode][3]; collect();
        } else left = span;
        break;
      case 'burn': if (elapsed >= 2.2) load(); break;
      case 'run':
        if (inside && dark && elapsed >= .63) { dark = false; sound('flap'); }
        if (elapsed >= 1) {
          out(); sound('tray', { gain: .66 });
          /* Let a spoiled tray sound different as it lands, clear of the clacks inside the case. */
          if (clacks !== n) sound('wrong', { gain: .4 });
          stage('take');
        }
        break;
      case 'take':
        if (elapsed >= .4) { stage('result'); if (answer) { say(answer); answer = ''; } else if (design()) alone(); }
        break;
      case 'result':
        if (active()) { if (!ui.calling) more(); }
        else if (elapsed >= (won ? 2.2 : .6)) load();
        break;
      case 'chain': walk(PULL, 'point'); stage('approach'); break;
      case 'approach': if (!maker.walking || elapsed >= 2.25) wind(true); break;
      case 'ready': walk(SILL, 'hold', 1.2); stage('prepare'); break;
      case 'wind': if (elapsed >= fall) arriveAtStart(); break;
      case 'roll': if (D.lit) landed(); break;
      case 'back': if (elapsed >= .58) turn(); break;
      case 'next': if (!ui.calling) load(); break;
      case 'compare': if (!ui.calling) makerWinds(); break;
      case 'again': if (elapsed >= 1.7) wind(); break;
      case 'wrong': wrong(); break;
    }
  }

  /* The task chooses the job. Walking can only change its object. A separate set of tools
     lets him revisit an earlier decision without a second meaning for E on the rim. */
  function job() {
    if (D.held) return { text: change ? GO.place : draw.guide ? GO.led : GO.lay };
    if (change) return { text: GO[change], grip: change === 'arrow', mark: ['mark', 'unmark'].includes(change) && change };
    if (phase === 'cut') return { text: GO.take, grip: draw.path.last, at: D.over ? null : D.where({ socket: [draw.path.last, 'a'] }) };
    if (phase === 'ring') return { text: undo ? GO.undo : GO.choose, mark: undo ? 'unmark' : 'mark', target: undo };
    if (phase !== 'edit') return null;
    if (!draw.red) return { text: fresh ? GO.three : GO.wind };
    const { type, blame, target } = draw.red;
    if (blame.arrow) return { text: GO.fix, grip: blame.arrow[0], at: D.where({ socket: blame.arrow }) };
    return { text: GO[type], mark: type === 'extra' ? 'unmark' : 'mark', target, at: D.where({ state: target }) };
  }
  function buttons() {
    if (ui.talking) return '';
    if ((mode === 'eyes' || inside) && phase === 'bake' && elapsed >= .45) return 'call';
    if (won) return 'again';
    if (D.held) return 'cancel';
    return change ? 'back' : canPull() ? 'pull' : '';
  }
  function tools() {
    if (ui.talking || D.held || !['cut', 'ring', 'edit'].includes(phase)) return [];
    if (!change) return D.laid.length > 1 || phase === 'edit' ? ['changes'] : [];
    if (change !== 'changes') return [];
    return ['arrow', ...(rings && D.finals.length < D.laid.length ? ['add'] : []), ...(D.finals.length ? ['remove'] : [])];
  }
  function press(key) {
    if (!here || game.ui.saying) return false;
    if (tools().includes(key)) {
      ui.shout(); change = ({ add: 'mark', remove: 'unmark' })[key] ?? key;
    } else if (key !== buttons()) return false;
    else if (key === 'call') call();
    else if (key === 'cancel') D.drop();
    else if (key === 'back') change = change === 'changes' ? '' : 'changes';
    else if (key === 'pull') pull();
    else if (key === 'again') { leave(); restart(); enter(); }
    return true;
  }
  const action = () => !game.ui.saying && active() && phase !== 'door' ? buttons() === 'call' ? press('call') : true : false;
  const keys = { KeyE: action, Enter: action, NumpadEnter: action, KeyT: () => press('pull'), KeyR: () => press('again'),
    KeyV: () => press('changes'), KeyZ: () => press('arrow'), KeyF: () => press('add'), KeyX: () => press('remove') };
  const editing = { ...keys, KeyQ: () => press(D.held ? 'cancel' : 'back') };
  let ownsQ;
  const chainSpot = { id: 'cuckoo-chain', ...chain, reach: 1.23, about: { ...chain, r: .48, tall: 1.85 }, verb: KEYS.pull, title: KEYS.chain,
    when: canPull, do: pull };
  /* The whole clock is one target for a finger. Both sides work underfoot, including during a jump. */
  const clockOpen = () => here && !ui.talking && phase === 'door';
  const west = { id: 'cuckoo-box', ...front, d: 1.95, round: 2, reach: 1.87, about: { ...at(5.1, -4.46), r: 1.28, tall: 2.35 },
    verb: KEYS.enter, title: KEYS.clock, when: clockOpen, do: enterBox };
  const south = { ...west, ...at(5.2, -3.54), id: 'cuckoo-dial', about: null, d: 0, w: 2.4, reach: 1.3 };
  const talk = maker.spot({ id: 'cuckoo-maker', reach: 1.95, about: { get x() { return maker.x; }, get z() { return maker.z; }, r: .5, get tall() { return maker.model.tall; } },
    when: () => here && won && n === 2 && !ui.talking, do: talkToMaker });
  const spots = [chainSpot, west, south, talk], ground = D.spots.find(s => s.ground);
  function controls() {
    const edit = phase === 'edit', key = buttons();
    const q = key === 'cancel' || key === 'back';
    if (q !== ownsQ) { ownsQ = q; game.keys(q ? editing : keys); }
    draw.controls(job() ?? {}, ui.talking || markDelay > 0, ['chain', 'wind', 'ready'].includes(phase), phase === 'cut', !!change, ui.line === SAY.ring);
    ui.button(key); ui.tools(tools());
    /* When editing, the old tray is over. Count the clack for the arrow in hand, even if its mistake
       only became apparent later. A detached circle has no place in that count yet. */
    const from = D.held?.from, k = (edit || change) && from ? draw.path.ids.indexOf(from) + 1 : 0;
    const shown = edit || change ? k ? beat(k, n) : null : design() && !empty && clacks <= n ? clacks : null;
    ui.score(dark, n === 3 || won ? 3 : ears >= 2 ? 2 : eyes ? 1 : 0, shown);
    const all = !ui.talking && D.group.visible && design(), map = !ui.talking && (design() || phase === 'door');
    const count = all ? D.spots.length : Number(map);
    if (spots.length !== 4 + count) spots.splice(4, spots.length, ...all ? D.spots : map ? [ground] : []);
  }
  function goal() {
    if (phase === 'door') return { text: GO.enter, at: door };
    if (active()) return { text: mode === 'show' ? GO.look : inside ? GO.dark : GO.call };
    if (won) return { text: n === 2 ? GO.more : GO.over, tag: GOAL.tag, at: n === 2 ? { x: maker.x, z: maker.z, y: maker.y + maker.model.tall } : { ...at(0, 7.6), y: .5 } };
    const task = job();
    if (task) return task;
    /* The lantern lights its disc. A second pointer there would cover the number on the plate. */
    if (D.lit) return { text: GO.watch };
    const p = box.lantern.visible ? box.lantern.position : lamp.position;
    return { text: GO.watch, at: { ...(box.lantern.visible ? at(p.x, p.z) : { x: p.x, z: p.z }), y: p.y + .92 } };
  }
  function restart() {
    draw.reset(); box.hang(); said.clear(); firstMove = true; invited = explained = eyes = won = begun = rings = fresh = false; ears = spoiled = 0; n = 2; answer = '';
  }
  function enter() {
    here = true; wide = false; idle = 0; ui.enter(); ownsQ = null;
    if (!eyes) {
      /* The maker is shared. He can only come over and see the smoke when the player steps onto these tiles. */
      const burnt = phase === 'burn';
      mode = 'eyes'; out(); stand(SILL, 'hold'); empty = false; colourIn = 0;
      if (burnt) { stage('scorched'); shout(SAY.burns); }
      else { fire.show(0); stage('start'); say(SAY.start, .8); }
    }
    else if (ears < 2) { mode = 'ears'; exitBox(!invited); }
    else {
      mode = won ? 'forever' : 'guard'; stand(BOARD, 'write');
      if (won) wind();
      else if (!explained) { stand(SILL, 'hold'); introduce(); }
      else stage('edit');
    }
    controls();
  }
  function leave() {
    here = false; change = ''; undo = null; answer = ''; outside(); putAway(); maker.haste = 1; ui.leave(); spots.length = 4;
    mode = 'outside'; stage('away');
  }
  function showingDoor() { return ui.talking && (phase === 'door' || phase === 'advice' && spoiled === 3); }
  function view(w, height) {
    const portrait = w < height;
    /* The floor hides the sign while framed. Give him his own camera and the filled squares at the exit. */
    if (won && n === 3 && !ui.talking && h.z > at(0, 5).z) return null;
    if (showingDoor()) return { from: { ...at(-.7, .8), y: 3.8 }, at: { ...at(2.1, -4.4), y: .83 }, across: 10.1, alone: true };
    if (active() && !['door', 'hop'].includes(phase) && (!wide || ui.talking || ui.calling)) {
      const peek = dark && spoiled >= 3, x = peek ? 0 : -1.68;
      return { from: { ...at(x, portrait ? -1.05 : -.39), y: portrait ? 3.45 : 2.54 }, at: { ...at(x, -4.66), y: .92 }, across: peek ? 4.2 : 7.24, alone: true };
    }
    if (design() && ui.talking && !portrait) {
      const x = w / height > 2 ? 3.9 : 3.15;
      return { from: { ...at(x, 7.65), y: 11.64 }, at: { ...at(x, .46), y: .21 }, across: 13.6, talk: 'right' };
    }
    if (portrait) {
      /* Leave the right-hand plate and the pigeon's head in the picture as he walks behind it. */
      const x = n === 3 ? .48 : .1;
      const shift = ui.talking ? 2.6 : 0;
      return { from: { ...at(x, 5.7 + shift), y: 11.6 }, at: { ...at(x, .34 + shift), y: .21 }, across: design() ? n === 3 ? 13.45 : 12.6 : 14.8 };
    }
    return { from: { ...at(0, 7.65), y: 11.64 }, at: { ...at(0, .46), y: .21 }, across: 13.6 };
  }
  return { solids, spots, enter, leave, goal: () => ui.talking ? null : goal(), restart, view, /* The menu asks for the restart row when it opens. Put the loose end back before it resumes. */
    begun() { if (game.mode === 'menu' && D.held) D.drop(); return begun; }, won: () => [eyes, ears >= 2, n === 3 || won],
    update(dt, time, who) {
      if (here) {
        const moving = !!(who.wx || who.wz || game.input.right || game.input.ahead);
        if (inside && phase !== 'hop' && (!ui.talking || phase === 'result')) {
          pushed = moving ? pushed + dt : 0;
          if (pushed >= .3) {
            if (['run', 'take', 'result'].includes(phase)) leaving = true;
            else exitBox();
          }
        }
        idle = moving ? 0 : idle + dt; wide = !inside && (moving || wide && idle < .85);
        if (D.group.visible) draw.update(dt, time, who);
      }
      /* Finish the turn he has already heard, even while the next one waits for him to read. */
      if (colourIn > 0 && (colourIn -= dt) <= 0) fire.show(clacks, n);
      if (!here || !ui.reading(dt)) tick(dt);
      fire.update(dt, time, up, left / span, away, empty, here && maker.posed === 'write' && !maker.walking);
      box.update(dt, showingDoor(), phase === 'chain' && ui.line === SAY.why[2]);
      if (here) { controls(); ui.update(dt, dark, spoiled >= 3, phase === 'run' && clacks === 3, design() ? 'draw' : phase === 'door' ? 'door' : 'play'); }
    },
    probe: { D, get state() { return { mode, phase, clacks, left, span, elapsed, dark, colour: fire.colour, line: ui.line, talking: ui.talking, light: D.lit, red: draw.red,
      held: D.held, eyes, ears, won, n, button: buttons(), goal: goal().text, change, spoiled, guide: draw.guide }; } }
  };
}

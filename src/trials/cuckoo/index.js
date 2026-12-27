/* The cuckoo on the maker's paper. A call belongs to the tray in the oven when it was made. The run to the oven and
   the answer can finish even if the pigeon is already pushing to get out. Later the same glass drives the drawing.
   All the waits belong to update, including the two knocks. No timer can start a tray on another square. */
import { arrive, caught, judge, witnessed } from './rules.js';
import { drawing } from './drawing.js';
import { clock, oven, tiles } from './oven.js';
import { screen } from './screen.js';
import { GO, KEYS, SAY } from './words.js';
import { GOAL } from '../lines.js';

const BOARD = [-3.84, -3.86, -1.65], SILL = [-1.12, -4.13, 1.99], GUARD = [-1.29, -4.11, .38], PULL = [3.53, -3.6, 1.6];
const runs = { eyes: 3.6, show: 3, ears: 3.6, guard: 3, alone: 2.6, forever: 2.6, outside: 5 };
export async function createTrial(ctx) {
  const { game, maker, at, rest, group } = ctx, h = game.hero, solids = tiles(group, at);
  await rest(); const fire = oven(group); await rest();
  const draw = await drawing(ctx, laid, marked), { D } = draw;
  await rest(); const box = clock(group, D), ui = screen(game, maker, press), say = ui.say;
  const door = { ...at(4.2, -4.46), y: 1.55 }, front = at(3.43, -4.46), chain = at(4.23, -3.36);
  const lamp = D.group.getObjectByName('rolling lantern'), said = new Set();
  let here = false, begun = false, eyes = false, ears = 0, won = false, rings = false, spoiled = 0, n = 2, fresh = false;
  let mode = 'outside', phase = 'bake', elapsed = 0, span = 5, left = 5, clacks = 0, colourIn = 0, away = false, up = true, empty = false;
  let inside = false, dark = false, pushed = 0, leaving = false, idle = 0, wide = false, lastPull = 0;
  let rolling = null, gold = 0, help = '', fall = 0, markDelay = 0, catchUp = false, answer = '';
  const active = () => ['eyes', 'ears', 'show'].includes(mode);
  const design = () => ['guard', 'alone', 'forever'].includes(mode);
  const sound = (name, more) => game.sound(name, here ? more : { ...at(0, -4.8), far: 9, ...more });
  const once = key => { if (!said.has(key)) { said.add(key); say(SAY[key]); } };
  /* The maker belongs to the whole sheet until the pigeon steps in. */
  const smoke = { ...at(0, -4.3), y: 1.85 };
  game.label({ text: SAY.burns, at: smoke, look: 'speech', far: 21,
    when: () => !here && phase === 'burn' && fire.colour === 3 && Math.abs(h.x - smoke.x) < 8 });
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
    clacks++; colourIn = .2; fire.flip(); if (dark) ui.clack();
    sound('clack', { gain: dark ? .68 : 1 });
  }
  function load() {
    if (here && !['start', 'prepare'].includes(phase)) say('');
    clacks = colourIn = 0; away = empty = false; fire.show(0, n); sound('tray');
    stage('load');
  }
  /* The sand runs for the arrow about to be followed, never for the one just taken. */
  function turn() {
    span = design() && !won && draw.walked.has(D.lit) ? 1.2 : runs[mode];
    left = span; up = true; stage('bake');
  }
  function bake() {
    turn();
    if (mode === 'guard' || mode === 'show') walk(GUARD, 'idle');
    else if (mode !== 'outside') { walk(BOARD, 'write'); if (mode === 'alone') once('draw'); }
    if (inside) { dark = true; sound('flap'); }
  }
  function collect() {
    up = catchUp; stage('run'); walk(SILL, 'hold', .97);
  }
  function call() {
    begun = true;
    const heard = phase === 'wait' ? clacks : caught(clacks, left);
    catchUp = heard > clacks;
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
    inside = dark = leaving = catchUp = false; h.freeze(false); pushed = 0;
  }
  function enterBox() {
    if (phase !== 'door') return;
    inside = true; h.freeze('calm'); h.fly({ ...door, y: .95 }, .4, { arc: .38 });
    say(''); stage('hop');
  }
  function exitBox(first = false) {
    outside(); out(); stage('door'); stand(SILL, 'hold');
    if (first) once('enter'); else say(SAY.box);
  }
  function more() {
    if (mode === 'eyes' && eyes) { mode = 'ears'; exitBox(true); return; }
    if (mode === 'ears' && ears >= 2) {
      outside(); mode = 'guard'; say(SAY.why); walk(PULL, 'point'); stage('chain'); return;
    }
    if (leaving) { exitBox(); return; }
    if (mode === 'eyes' && spoiled === 2) mode = 'show';
    else if (mode === 'show') { mode = 'eyes'; load(); say(SAY.next); return; }
    else if (mode === 'ears' && [2, 3].includes(spoiled)) {
      say(spoiled === 3 ? SAY.ajar : SAY.count); stage('advice'); return;
    }
    load();
  }

  /* Only the opening and the change from guarding to painting wind by themselves. A pull always starts a fresh tray. */
  function cuckoo() { box.call(); sound('flap'); sound('cuckoo', { delay: .16 }); }
  function putAway() {
    rolling = null; help = ''; out(); colourIn = 0; draw.restLamp(); box.hang();
  }
  function wind(first = false) {
    putAway(); draw.clear(); fresh = false; gold = clacks = 0; empty = true;
    mode = won ? 'forever' : draw.path.to ? 'alone' : 'guard';
    if (!D.group.visible) { D.group.visible = true; sound('pencil'); }
    fall = first ? 1.6 : .8; box.wind(fall); sound('wind'); lastPull = 1; stage('wind');
    if (first) once('wound');
  }
  function canPull() {
    return here && design() && !D.held && !draw.guide && lastPull <= 0 && !['chain', 'wind', 'again'].includes(phase);
  }
  function pull() { if (canPull()) { wind(); say(SAY.pull); } }
  function makerWinds() { say(''); out(); walk(PULL, 'point', 1.3); stage('again'); }
  function arriveAtStart() {
    const start = arrive(D.machine, null, 0, false, n);
    D.lamp(start.at);
    if (start.call) { cuckoo(); say(SAY.before); stage('wrong'); return; }
    if (mode === 'guard' && ui.line !== SAY.pull) once('guard');
    walk(SILL, 'hold', 1.2); stage('prepare');
  }
  function roll() {
    const from = D.lit;
    rolling = arrive(D.machine, from, clacks, mode === 'guard', n);
    /* The floor seats the lantern as the roll's promise resumes. An interrupted roll must leave it on the hook. */
    D.roll('a').then(() => { if (!here || ['wind', 'edit'].includes(phase)) D.lamp(null); });
    left = span;
    if (!rolling) {
      out(); sound('stuck'); sound('pencil'); draw.cuts.add(from); stage('cut'); once('stuck');
      return;
    }
    rolling.from = from; stage('roll');
  }
  function laid() {
    if (phase === 'cut') roll();
    else { if (!draw.red) { say(''); help = ''; } stage('edit'); }
  }
  function marked(id, yes, x, z) {
    markDelay = .32;
    if (!yes) sound('wipe', { gain: .5 });
    else { sound('coo'); sound('pencil'); box.ripple(x, z); }
    if (phase === 'edit' && !draw.red) { help = ''; say(''); }
    if (phase === 'ring' && yes) {
      if (D.lit === id) { cuckoo(); say(SAY.late); } else say(SAY.elsewhere);
      stage('next');
    }
    /* A ring changed while the clock runs must prove itself from winding before the game can end. */
    if (mode === 'alone' && phase !== 'edit') gold = -1;
  }
  function guarded({ call, take, wrong }) {
    if (take) { out(); if (!call) rings = true; }
    if (wrong) say(call ? SAY.soon(clacks) : SAY.silent);
    if (draw.path.to && wrong) {
      out(); stage(witnessed(judge(D.machine, n), clacks, n) ? 'wrong' : 'compare'); return;
    }
    if (!take) {
      if (away) { away = false; sound('tray'); stage('back'); } else turn();
    } else if (!call) stage('ring');
    else { say(SAY.timely); stage(draw.path.to ? 'compare' : 'next'); }
  }
  function landed() {
    const step = rolling; rolling = null; draw.walked.add(step.from);
    if (step.call) cuckoo();
    if (mode === 'guard') guarded(step);
    else if (step.take) collect();
    else turn();   /* A missed call gets the extra turn that really burns the tray. */
  }
  function wrong() {
    const fault = judge(D.machine, n);
    if (!fault) { makerWinds(); return; }
    help = draw.fail(fault); stage('edit');
  }
  function alone() {
    if (won) return;
    if (clacks !== n) {
      if (clacks > n) rings = true;
      say(clacks < n ? SAY.soon(clacks) : SAY.coal(n)); stage('wrong'); return;
    }
    if (gold < 0) { stage('compare'); return; }
    if (++gold === 2) { won = true; mode = 'forever'; say(n === 2 ? SAY.done : SAY.bread); stage('win'); }
  }
  function talkToMaker() {
    if (!won) { say(phase === 'ring' ? SAY.silent : SAY.arrow, 4.5); return; }
    if (n === 3) { say(SAY.circles, 5.5); return; }
    putAway(); won = false; mode = 'guard'; n = 3; fresh = true; draw.recipe(n);
    say(SAY.recipe); sound('pencil'); stage('edit');
  }

  function tick(dt) {
    elapsed += dt; lastPull -= dt; markDelay -= dt;
    if (colourIn > 0 && (colourIn -= dt) <= 0) fire.show(clacks, n);
    if (up && phase !== 'roll') left -= dt;
    switch (phase) {
      case 'start': if (elapsed >= 1.5) load(); break;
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
          if (clacks === 1) { say(SAY.blond); left = span; } else { answer = SAY.gold; collect(); }
        } else if (clacks === 2 && spoiled >= (inside ? 4 : 3)) {
          out(); walk(SILL, 'hold'); stage('wait'); say(SAY.wait);
        } else if (clacks === 3) {
          if (inside) { sound('knock'); sound('knock', { delay: .3 }); }
          spoiled++; answer = SAY[mode][3]; collect();
        } else left = span;
        break;
      case 'burn': if (elapsed >= 2.2) load(); break;
      case 'run':
        if (catchUp && left <= 0) { clack(); up = catchUp = false; }
        if (inside && dark && elapsed >= .63) { dark = false; sound('flap'); }
        if (elapsed >= 1) { out(); sound('tray', { gain: .66 }); stage('take'); }
        break;
      case 'take':
        if (elapsed >= .4) { stage('result'); if (active()) { say(answer); answer = ''; } else alone(); }
        break;
      case 'result': if (elapsed >= 2.2) active() ? more() : load(); break;
      case 'advice': if (elapsed >= 2.9) load(); break;
      case 'chain': if (elapsed >= 2.25) wind(true); break;
      case 'wind': if (elapsed >= fall) arriveAtStart(); break;
      case 'roll': if (D.lit) landed(); break;
      case 'back': if (elapsed >= .58) turn(); break;
      case 'ring': if (elapsed >= 12) { say(SAY.shrug); stage('next'); } break;
      case 'next': if (elapsed >= 2.2) load(); break;
      case 'compare': if (elapsed >= 2.2) makerWinds(); break;
      case 'again': if (elapsed >= 1.7) wind(); break;
      case 'wrong': if (elapsed >= 1.5) wrong(); break;
      case 'edit': if (help && elapsed >= 1.5 && !D.held) { say(help, 5); help = ''; } break;
      case 'win': if (elapsed >= 2.7) { load(); if (n === 2) say(SAY.circles, 5.5); } break;
    }
  }

  function buttons() {
    if ((mode === 'eyes' || inside) && (phase === 'wait' || phase === 'bake' && elapsed >= .45)) return 'call';
    if (won) return 'again';
    if (D.held) return 'cancel';
    return phase === 'edit' && !draw.guide ? 'pull' : '';
  }
  function press(key) {
    if (!here || game.ui.saying || key !== buttons()) return false;
    if (key === 'call') call();
    if (key === 'cancel') D.drop();
    if (key === 'pull') makerWinds();
    if (key === 'again') { leave(); restart(); enter(); }
  }
  const action = () => active() && phase !== 'door' ? buttons() === 'call' ? press('call') : true : false;
  const keys = { KeyE: action, Enter: action, NumpadEnter: action, KeyQ: () => press('cancel'), KeyT: () => press('pull'), KeyR: () => press('again') };
  const chainSpot = { id: 'cuckoo-chain', ...chain, reach: 1.23, about: { ...chain, r: .48, tall: 1.85 }, verb: KEYS.pull, title: KEYS.chain,
    when: canPull, do: pull };
  /* The whole clock is one target for a finger. Both sides work underfoot, including during a jump. */
  const clockOpen = () => here && (phase === 'door' || won && (canPull() || Math.hypot(h.x - chain.x, h.z - chain.z) > 1.23));
  const west = { id: 'cuckoo-box', ...front, d: 1.95, round: 2, reach: 1.87, about: { ...at(5.1, -4.46), r: 1.28, tall: 2.35 },
    verb: KEYS.enter, title: KEYS.clock, when: clockOpen, do: () => won ? say(SAY.full) : enterBox() };
  const south = { ...west, ...at(5.2, -3.54), id: 'cuckoo-dial', about: null, d: 0, w: 2.4, reach: 1.3 };
  const talk = maker.spot({ id: 'cuckoo-maker', reach: 1.95, about: { get x() { return maker.x; }, get z() { return maker.z; }, r: .5, tall: 1.55 },
    when: () => here && design(), do: talkToMaker });
  const spots = [chainSpot, west, south, talk], ground = D.spots.find(s => s.ground);
  function controls(dt) {
    const edit = phase === 'edit', cut = phase === 'cut';
    const mark = rings && !won && markDelay <= 0 && (edit || cut || ['ring', 'next', 'bake', 'back'].includes(phase));
    draw.controls(cut, mark, edit, phase === 'ring', dt); ui.button(buttons());
    const all = D.group.visible && design(), map = design() || phase === 'door';
    const count = all ? D.spots.length : Number(map);
    if (spots.length !== 4 + count) spots.splice(4, spots.length, ...all ? D.spots : map ? [ground] : []);
  }
  function goal() {
    if (phase === 'door') return { text: GO.enter, at: door };
    if (active()) return { text: mode === 'show' ? GO.look : inside ? GO.dark : GO.call };
    if (won) return { text: n === 2 ? GO.more : GO.over, tag: GOAL.tag, at: n === 2 ? { x: maker.x, z: maker.z, y: 1.9 } : null };
    if (D.held) return { text: draw.guide ? GO.led : GO.lay };
    if (phase === 'cut') return { text: GO.take, at: D.where({ socket: [draw.path.last, 'a'] }) };
    if (draw.red && phase === 'edit') {
      const { type, blame, target } = draw.red;
      return { text: blame.arrow ? draw.guide ? GO.led : GO.fix : GO[type], at: D.where(blame.arrow ? { socket: blame.arrow } : { state: target }) };
    }
    if (phase === 'ring') return { text: GO.choose };
    if (phase === 'edit') return { text: fresh ? GO.three : GO.wind };
    const p = box.lantern.visible ? box.lantern.position : lamp.position;
    return { text: GO.watch, at: { ...(box.lantern.visible ? at(p.x, p.z) : { x: p.x, z: p.z }), y: p.y + .92 } };
  }
  function restart() {
    draw.reset(); box.hang(); said.clear(); eyes = won = begun = rings = fresh = false; ears = spoiled = 0; n = 2; answer = '';
  }
  function enter() {
    here = true; wide = false; idle = lastPull = 0; ui.enter(); game.keys(keys);
    if (!eyes) { mode = 'eyes'; out(); stand(SILL, 'hold'); stage('start'); say(SAY.start, 4.2); }
    else if (ears < 2) { mode = 'ears'; exitBox(!said.has('enter')); }
    else {
      mode = won ? 'forever' : 'guard'; stand(BOARD, 'write');
      if (won) wind();
      else if (!D.group.visible) { say(SAY.why); walk(PULL, 'point'); stage('chain'); }
      else stage('edit');
    }
    controls(0);
  }
  function leave() {
    here = false; outside(); putAway(); maker.haste = 1; ui.leave(); spots.length = 4;
    mode = 'outside'; stage('away');
  }
  function view(w, height) {
    const portrait = w < height;
    if (active() && !['door', 'hop'].includes(phase) && !wide) {
      const peek = inside && spoiled >= 3, x = peek ? 0 : -1.68;
      return { from: { ...at(x, portrait ? -1.05 : -.39), y: portrait ? 3.45 : 2.54 }, at: { ...at(x, -4.66), y: .92 }, across: peek ? 4.2 : 7.24, alone: true };
    }
    if (portrait) {
      /* Leave the right-hand plate and the pigeon's head in the picture as he walks behind it. */
      const x = n === 3 ? .48 : .1;
      return { from: { ...at(x, 5.7), y: 11.6 }, at: { ...at(x, .34), y: .21 }, across: design() ? n === 3 ? 13.45 : 12.6 : 14.8 };
    }
    return { from: { ...at(0, 7.65), y: 11.64 }, at: { ...at(0, .46), y: .21 }, across: 13.6 };
  }
  return { solids, spots, enter, leave, goal, restart, view, /* The menu asks for the restart row when it opens. Put the loose end back before it resumes. */
    begun() { if (game.mode === 'menu' && D.held) D.drop(); return begun; }, won: () => [eyes, ears >= 2, n === 3 || won],
    update(dt, time, who) {
      if (here) {
        const moving = !!(who.wx || who.wz || game.input.right || game.input.ahead);
        if (inside && phase !== 'hop') {
          pushed = moving ? pushed + dt : 0;
          if (pushed >= .3) {
            if (['run', 'take', 'result'].includes(phase)) leaving = true;
            else exitBox();
          }
        }
        idle = moving ? 0 : idle + dt; wide = !inside && (moving || wide && idle < .85);
        if (D.group.visible) draw.update(dt, time, who);
      }
      tick(dt); fire.update(dt, time, up, left / span, away, empty); box.update(dt);
      if (here) { controls(dt); ui.update(dt, dark, spoiled >= 3, phase === 'run' && clacks === 3, design() ? 'draw' : phase === 'door' ? 'door' : 'play'); }
    },
    probe: { D, get state() { return { mode, phase, clacks, left, span, elapsed, dark, colour: fire.colour, line: ui.line, light: D.lit, red: draw.red,
      held: D.held, eyes, ears, won, n, button: buttons(), goal: goal().text, spoiled, guide: draw.guide }; } }
  };
}

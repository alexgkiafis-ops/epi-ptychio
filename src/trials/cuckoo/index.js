/* The cuckoo on the maker's paper. He draws until the pigeon calls him over, first by sight and then through a closed door.
   While he guards, a cut arrow holds exactly one turn of the glass. Once the path closes he can turn his back again.
   All the waits belong to update, including the two knocks. Leaving never leaves a callback to start a tray on another square. */
import { arrive, caught, judge, witnessed } from './rules.js';
import { drawing } from './drawing.js';
import { clock, oven, tiles } from './oven.js';
import { screen } from './screen.js';
import { GO, KEYS, SAY } from './words.js';

const BOARD = [-3.84, -3.86, -1.65], SILL = [-1.12, -4.13, 1.99], GUARD = [-1.29, -4.11, .38], PULL = [3.53, -3.6, 1.6];
const runs = { eyes: 5, show: 5, ears: 4, guard: 4, alone: 3, forever: 3, outside: 5 };
export async function createTrial(ctx) {
  const { game, maker, at, rest, group } = ctx, h = game.hero, solids = tiles(group, at);
  await rest(); const fire = oven(group); await rest();
  const draw = await drawing(ctx, laid, marked), { D } = draw;
  await rest(); const box = clock(group, D), ui = screen(game, maker, press), say = ui.say;
  const door = at(5.2, -3.41), chain = at(4.23, -3.36), base = D.where({ state: 'p0' });
  let here = false, begun = false, eyes = false, ears = 0, won = false, rings = false, warned = false, spoiled = 0, ajar = false;
  let mode = 'outside', phase = 'bake', elapsed = 0, left = 5, clacks = 0, colourIn = 0, away = false, up = true, empty = false;
  let inside = false, dark = false, pushed = 0, free = 0, idle = 0, wide = false, returning = false, lastPull = 0;
  let rolling = null, gold = 0, help = '', shown = '', rush = false, markDelay = 0, catchUp = false;
  const active = () => ['eyes', 'ears', 'show'].includes(mode);
  const design = () => mode === 'guard' || mode === 'alone' || won;
  const sound = (name, more) => game.sound(name, here ? more : { ...at(0, -4.8), far: 9, ...more });
  /* The maker belongs to the whole sheet until the pigeon steps in. The smoking tray can already be seen from outside. */
  const smoke = { ...at(0, -4.3), y: 1.85 };
  game.label({ text: SAY.burns, at: smoke, look: 'speech', far: 21,
    when: () => !here && phase === 'burn' && fire.colour === 3 && Math.abs(h.x - smoke.x) < 8 });
  const run = () => mode === 'alone' && rush ? 2.2 : runs[mode];
  function stage(next) { phase = next; elapsed = 0; }
  function walk([x, z, yaw], pose, speed = 1) {
    const p = at(x, z);
    maker.look('ahead'); maker.pose(pose); maker.haste = speed;
    maker.walk(p.x, p.z, { yaw, run: true });
  }
  function stand([x, z, yaw], pose) {
    const p = at(x, z); maker.place(p.x, p.z, yaw); maker.pose(pose); maker.look('ahead');
  }
  function board() { walk(BOARD, 'write'); }
  function out() { away = true; up = false; }
  function clack() {
    clacks++; colourIn = .2; fire.flip(); left = run();
    sound('clack', { gain: dark ? .68 : 1 });
  }
  function load() {
    clacks = colourIn = 0; left = run(); away = empty = false; fire.show(0); sound('tray');
    stage('load');
  }
  function bake() {
    stage('bake'); left = run(); up = true; free = .45;
    if (mode === 'guard' || mode === 'show') walk(GUARD, 'idle');
    else if (mode !== 'outside') board();
    if (inside) { dark = true; say(''); sound('flap'); }
  }
  function call() {
    if (!active()) return false;
    if (phase !== 'bake' && phase !== 'wait' || free > 0 || mode === 'show') {
      if (mode === 'show') say(SAY.watch, 1.6);
      else if (!dark && ['take', 'result', 'load'].includes(phase)) say(SAY.busy, 1.6);
      else sound('tick', { gain: .45 });
      return;
    }
    begun = true;
    sound('coo'); if (inside) sound('flap'); dark = false;
    catchUp = phase === 'bake' && caught(clacks, left) > clacks;
    collect();
  }
  function collect() {
    up = catchUp; stage('run'); walk(SILL, 'hold', .97);
  }
  function outside() { inside = dark = ajar = catchUp = false; h.freeze(false); pushed = 0; }
  function enterBox() {
    if (phase !== 'door') return;
    inside = true; h.freeze('calm'); h.face(door.x, door.z - 1); pushed = -.3;
    say(''); walk(SILL, 'hold'); stage('prepare');
  }
  function exitBox() {
    outside(); out(); stage('door'); say(SAY.enter); stand(SILL, 'hold');
  }
  function manual() {
    if (mode === 'show') { say(SAY.gold); return; }
    if (clacks !== 2) { spoiled++; say(SAY[mode][clacks]); return; }
    spoiled = 0;
    if (mode === 'eyes') { eyes = true; say(SAY.eyes[2]); }
    else if (++ears === 2) say(SAY.two);
  }
  function more() {
    if (mode === 'eyes' && eyes) { mode = 'ears'; exitBox(); return; }
    if (mode === 'ears' && ears >= 2) {
      outside(); mode = 'guard'; say(SAY.why); walk(PULL, 'point'); stage('chain'); return;
    }
    if (mode === 'eyes' && spoiled === 2) mode = 'show';
    else if (mode === 'show') { mode = 'eyes'; say(SAY.next); }
    else if (mode === 'ears') {
      ajar = spoiled === 3;
      if (spoiled === 2 || ajar) { say(ajar ? SAY.ajar : SAY.count); stage('advice'); return; }
    }
    load();
  }

  /* Winding never uses an arrow. A completed drawing can even call before he has a tray. */
  function cuckoo() { box.call(); sound('flap'); sound('cuckoo', { delay: .16 }); }
  function wind(next, first = false) {
    draw.restLamp(); mode = next; help = ''; rolling = null; gold = 0; out(); empty = true;
    D.group.visible = true; box.wind(true); sound('wind'); sound('pencil'); lastPull = 1;
    returning = first; stage('wind');
  }
  function pull() {
    if (lastPull > 0 || phase === 'chain') return;
    if (won) {
      /* A clack already heard owns its call. A pull during that roll changes the starting point of the next one. */
      lastPull = 1; D.hurry();
      if (rolling) rolling.rewind = true; else D.lamp('p0');
      box.wind(false); sound('wind');
      return;
    }
    if (phase !== 'sleep') say(SAY.pull);
    wind('guard', phase === 'sleep');
  }
  function startAlone() {
    if (!draw.path.to || D.held || won || draw.guide) return;
    const now = JSON.stringify(D.machine);
    rush = shown === now; shown = now; say(SAY.again); out(); walk(PULL, 'point', 1.2); stage('again');
  }
  function arriveAtStart() {
    const turn = arrive(D.machine, null, 0);
    D.lamp(turn.at);
    if (turn.call) cuckoo();
    if (mode === 'alone' && turn.call) { clacks = 0; stage('wrong'); say(SAY.alone[0]); return; }
    if (returning) { if (!turn.call) say(SAY.wound); stage('stand'); }
    else { walk(SILL, 'hold', 1.2); stage('prepare'); }
  }
  function roll() {
    rolling = arrive(D.machine, D.lit, clacks, mode === 'guard');
    /* A walk out or a new winding can end a roll. The floor finishes seating the lantern when its promise resumes. */
    D.roll('a').then(() => { if (!here || phase === 'wind' || phase === 'sleep') D.lamp(null); });
    if (!rolling) {
      out(); sound('stuck'); stage('cut');
      if (!warned) { say(SAY.stuck); warned = true; }
      return;
    }
    stage('roll');
  }
  function laid() {
    if (phase === 'cut') roll();
    else if (!draw.path.to) { out(); stage('open'); }
    else stage('edit');
  }
  function marked(id, yes, x, z) {
    markDelay = .36;
    if (!yes) { sound('wipe', { gain: .5 }); return; }
    sound('coo'); sound('pencil'); box.ripple(x, z);
    if (phase === 'ring' && D.lit === id) { cuckoo(); say(SAY.late); stage('next'); }
  }
  function guarded({ call, take, wrong }) {
    const first = !rings && take && !call;
    if (take) { out(); if (first) rings = true; }
    if (draw.path.to && wrong) {
      out(); say(first ? SAY.ready : call ? SAY.early : SAY.quiet);
      stage(witnessed(judge(D.machine), clacks) ? 'wrong' : 'compare'); return;
    }
    if (!take) {
      if (call) say(SAY.early);
      if (away) { away = false; sound('tray'); stage('back'); } else stage('bake');
    } else if (first) { say(SAY.ready); stage('ring'); }
    else if (draw.path.to) { say(SAY.timely); stage('compare'); }
    else { if (!call) say(SAY.quiet); stage('next'); }
  }
  function landed() {
    const turn = rolling; rolling = null;
    if (turn.rewind) D.lamp('p0');
    if (turn.call) cuckoo();
    if (mode === 'guard') guarded(turn);
    else if (turn.take) collect();
    else stage('bake');   /* Including a missed call. Let the third turn really happen. */
  }
  function wrong() {
    const fault = judge(D.machine);
    if (!fault) return startAlone();
    help = draw.fail(fault); stage('edit');
  }
  function alone() {
    if (won) { if (clacks === 3) say(SAY.cost); return; }
    if (clacks !== 2) { say(SAY.alone[clacks]); stage('wrong'); return; }
    if (++gold === 2) { won = true; mode = 'forever'; say(SAY.done); stage('win'); }
  }
  function tick(dt) {
    elapsed += dt; free -= dt; lastPull -= dt; markDelay -= dt;
    if (colourIn > 0 && (colourIn -= dt) <= 0) fire.show(clacks);
    if (up) left -= dt;
    switch (phase) {
      case 'sleep': case 'door': case 'wait': case 'cut': break;
      case 'start': if (elapsed >= 1.5) load(); break;
      case 'prepare': if (elapsed >= 1.35 || !maker.walking) load(); break;
      case 'load': if (elapsed >= .55) bake(); break;
      case 'bake':
        if (left > 0) break;
        clack();
        if (mode === 'outside') { if (clacks === 3) { out(); stage('burn'); } }
        else if (design()) roll();
        else if (mode === 'show') { if (clacks === 1) say(SAY.blond); else collect(); }
        else if (mode === 'eyes' && spoiled >= 3 && clacks === 2) { out(); walk(SILL, 'hold'); stage('wait'); say(SAY.wait); }
        else if (clacks === 3) {
          if (inside) { sound('knock'); sound('knock', { delay: .3 }); }
          collect();
        }
        break;
      case 'burn': if (elapsed >= 2.2) load(); break;
      case 'run':
        /* In the half-second of grace the glass turns at its own time while he runs. */
        if (catchUp && left <= 0) { clack(); up = catchUp = false; }
        if (inside && dark && elapsed >= .63) { dark = false; sound('flap'); }
        if (elapsed >= 1) { out(); sound('tray', { gain: .66 }); stage('take'); }
        break;
      case 'take':
        if (elapsed >= .4) { stage('result'); if (active()) manual(); else alone(); }
        break;
      case 'result': if (elapsed >= 2.2) active() ? more() : load(); break;
      case 'advice': if (elapsed >= 2.9) load(); break;
      case 'chain': if (elapsed >= 2.25) wind('guard', true); break;
      case 'wind': if (elapsed >= .8) arriveAtStart(); break;
      case 'stand':
        if (D.over === 'p0' && elapsed >= .7) { say(SAY.guard); walk(SILL, 'hold', 1.25); stage('prepare'); }
        break;
      case 'roll': if (D.lit) landed(); break;
      case 'back': if (elapsed >= .58) { up = true; stage('bake'); } break;
      case 'ring': if (elapsed >= 12) { say(SAY.shrug); stage('next'); } break;
      case 'next': if (elapsed >= 2.2) load(); break;
      case 'compare': if (elapsed >= 2.15) startAlone(); break;
      case 'again': if (elapsed >= 2.1) wind('alone'); break;
      case 'wrong': if (elapsed >= 1.55) wrong(); break;
      case 'edit': if (help && elapsed >= 1.55 && !D.held) { say(help, 5); help = ''; } break;
      case 'open': if (elapsed >= 1.5) wind('guard'); break;
      case 'win': if (elapsed >= 2.7) { say(SAY.circles, 5.5); load(); } break;
    }
  }

  function buttons() {
    if (active() && (mode === 'eyes' || inside || mode === 'show')) return 'call';
    if (won) return 'again';
    if (D.held) return 'cancel';
    return draw.path.to && !draw.guide && !['sleep', 'again', 'wind'].includes(phase) ? 'test' : '';
  }
  function press(key) {
    if (!here || game.ui.saying || key !== buttons()) return false;
    if (key === 'call') return call();
    if (key === 'cancel') D.drop();
    if (key === 'test') startAlone();
    if (key === 'again') { leave(); restart(); enter(); }
  }
  const action = () => buttons() === 'call' ? press('call') : false;
  const keys = { KeyE: action, Enter: action, NumpadEnter: action, KeyQ: () => press('cancel'), KeyT: () => press('test'), KeyR: () => press('again') };
  const chainSpot = { id: 'cuckoo-chain', ...chain, reach: 1.23, about: { ...chain, r: .48, tall: 1.85 }, verb: KEYS.pull, title: KEYS.chain,
    when: () => here && design() && !['chain', 'wind', 'again'].includes(phase), do: pull };
  const caseSpot = { id: 'cuckoo-box', ...door, reach: 1.3, about: { ...door, r: .94, tall: 2.3 }, verb: KEYS.enter, title: KEYS.clock,
    when: () => here && (phase === 'door' || won), do: () => won ? say(SAY.full) : enterBox() };
  const talk = maker.spot({ id: 'cuckoo-maker', reach: 1.95, about: { get x() { return maker.x; }, get z() { return maker.z; }, r: .5, tall: 1.55 },
    when: () => here && (design() || phase === 'door'), do: () =>
    say(phase === 'door' ? SAY.box : won ? SAY.circles : phase === 'ring' ? SAY.ring : draw.path.to ? SAY.test : SAY.arrow, 4.5) });
  const spots = [chainSpot, caseSpot, talk], ground = D.spots.find(s => s.ground);
  function controls(dt) {
    const edit = phase === 'edit', cut = phase === 'cut' && elapsed >= .5;
    const mark = rings && markDelay <= 0 && (edit || phase === 'ring' || cut || mode === 'guard' && ['bake', 'next', 'back'].includes(phase));
    draw.controls(cut, mark, edit, dt);
    ui.button(buttons(), phase !== 'wait' && (phase !== 'bake' || free > 0 || mode === 'show') && buttons() === 'call');
    /* Only offer the drawing's ground while looking down. That same ground lets a finger walk to the cupboard. */
    const all = D.group.visible && design(), map = design() || phase === 'door';
    const count = all ? D.spots.length : Number(map);
    if (spots.length !== 3 + count) spots.splice(3, spots.length, ...all ? D.spots : map ? [ground] : []);
  }
  function goal() {
    if (phase === 'door') return { text: GO.enter, at: { ...door, y: 1.5 } };
    if (active()) return { text: GO.call };
    if (phase === 'sleep') return { text: GO.wind, at: { ...chain, y: .9 } };
    if (phase === 'stand') return { text: GO.stand, at: base };
    if (D.held) return { text: GO.lay, why: GO.fresh };
    if (phase === 'cut') return { text: GO.take(D.words(draw.path.last)), at: D.where({ socket: [draw.path.last, 'a'] }) };
    if (phase === 'ring') return { text: GO.callHere, why: GO.here };
    if (phase === 'edit') return { text: draw.red ? draw.red.blame.arrow ? GO.fix : GO.change : GO.try };
    return null;
  }

  function restart() {
    draw.reset(); box.hang(); eyes = won = begun = rings = warned = ajar = false; ears = spoiled = 0; shown = '';
  }
  function enter() {
    if (won) restart();
    here = true; wide = false; idle = lastPull = 0; ui.enter(); game.keys(keys);
    if (!eyes) { mode = 'eyes'; out(); stand(SILL, 'hold'); stage('start'); say(SAY.start, 4.2); }
    else if (ears < 2) { mode = 'ears'; exitBox(); }
    else { mode = 'guard'; stand(BOARD, 'write'); stage('sleep'); }
    controls(0);
  }
  function leave() {
    here = false; outside(); out(); maker.haste = 1; box.hang(); draw.restLamp(); ui.leave(); spots.length = 3;
    mode = 'outside'; stage('burn'); help = ''; rolling = null;
  }
  const close = (portrait, peek) => {
    const x = peek ? 0 : -1.68, y = peek ? .94 : .92;
    return { from: { ...at(x, portrait ? -1.05 : -.39), y: portrait ? 3.45 : 2.54 }, at: { ...at(x, -4.66), y }, across: peek ? 4.2 : 7.24, alone: true };
  };
  function view(w, height) {
    const portrait = w < height;
    if (active() && phase !== 'door' && !wide) return close(portrait, inside && ajar);
    const y = portrait ? 9.15 : 11.64;
    return { from: { ...at(portrait ? .35 : 0, portrait ? 6.85 : 7.65), y }, at: { ...at(portrait ? .35 : 0, portrait ? .23 : .46), y: .21 }, across: portrait ? 10.1 : 13.6 };
  }
  return { solids, spots, enter, leave, goal, restart, view, begun: () => begun, won: () => [eyes, ears >= 2, won],
    update(dt, time, who) {
      if (here) {
        const moving = !!(who.wx || who.wz);
        if (inside) {
          pushed = moving ? pushed + dt : 0;
          if (pushed >= .3) exitBox();
        }
        idle = moving ? 0 : idle + dt; wide = !inside && (moving || wide && idle < .85);
        if (D.group.visible) D.update(dt, time, who);
      }
      tick(dt); fire.update(dt, time, up, left / run(), away, empty); box.update(dt);
      if (here) { controls(dt); ui.update(dt, dark, ajar, phase === 'run' && clacks === 3); }
    },
    probe: { D, get state() { return { mode, phase, clacks, left, elapsed, dark, colour: fire.colour, line: ui.line, light: D.lit, red: draw.red, held: D.held, eyes, ears, won }; } }
  };
}

/* The test bench: a room that uses everything docs/engine.md promises, once, and nothing else. Only for us (src/game/dev.js), and played
   from beginning to end by tools/play/demo.mjs, on a computer and on a phone. Whoever builds a place can copy from here:
     the gate      a lever that is pecked, a scene, a memory, somebody who is freed      the machine   a word, plates, skills, stuck
     the boxes     carrying and throwing      the porter   a talk with answers and a shove      the bench   tape, stack, buttons
     the goal      what to do now, from what is remembered      restart()   the menu's «Ξεκίνα πάλι αυτό το δωμάτιο» */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { fill, texture } from '../../../engine/paint.js';
import { box, circle } from '../../../engine/physics.js';
import { block, loft, pose } from '../../../engine/shapes.js';
import { role } from '../../../people/cast.js';
import { layout } from '../../../ui/drawing.js';
import { button, row, stack, tape, word } from '../../../ui/pieces.js';
import { paint, tones } from '../../../world/kit.js';

const W = 8, D = 5.5, H = 3, WALL = 4;                    /* the room, and where the wall with the gate stands */
const GATE = { z0: -1, z1: 1, h: 2.3 }, LEVER = { x: 1.6, z: -D + .15 }, BOX = { x: -6.6, z: -3.6 }, HEAP = { x: -3.6, y: .3, z: -4.2 };
/* Words that end in b: two states, and where each letter leads. */
const PLATES = { q_0: { x: -5, z: 1.6 }, q_1: { x: -1.8, z: 1.6 } }, STEP = { q_0: { a: 'q_0', b: 'q_1' }, q_1: { a: 'q_0', b: 'q_1' } }, R = .75, WORD = 'abb', FINAL = 'q_1';
const PULL = { at: { x: LEVER.x, y: 1.75, z: LEVER.z } }, THROUGH = { at: { x: WALL + .15, y: GATE.h + .55, z: 0 } };   /* where the arrow of the goal stands */
const SKILL = 'dfa-state-meaning', TRAP = 'Για L(M) δίνει', NOTE = { a: 'G4', b: 'Bb4' }, INK = '#1c1208', HOT = '#8a4b00';

export function createPlace(game) {
  const { mem } = game, h = game.hero, scene = new THREE.Scene();
  scene.background = new THREE.Color('#2b2534');
  scene.add(new THREE.AmbientLight('#cfc6ea', .5 * Math.PI));
  const sun = new THREE.DirectionalLight('#ffe2b0', .55 * Math.PI);
  sun.position.set(-.5, 1, .8); scene.add(sun);

  /* ---------- What stands still ---------- */
  const b = batch(([nx, ny], [x]) => { const k = .72 + .22 * ny + .1 * Math.max(0, -nx) - .012 * (x + W); return [k, k * .97, k * 1.04]; });
  const F = tones('#7d7a94', .7, .9, 1, 1.12), P = tones('#a86f4c', .6, .82, 1, 1.12);
  const tile = flat(texture(paint(32, 32, F, (g, w, t) => { fill(g, w, t, F[2], F[2]); g.fillStyle = F[1]; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16); g.fillStyle = F[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, t); }, { grain: 10 })));
  const wall = flat(texture(paint(32, 32, P, (g, w, t) => { fill(g, w, t, P[3], P[2], P[2], P[1]); g.fillStyle = P[0]; g.fillRect(0, t - 4, w, 4); }, { grain: 10 }))), plain = flat();
  b.add(block(-W, W, -.2, 0, -D, D, { size: 2, skip: 'xXyzZ' }), tile);
  for (const [x0, x1, z0, z1] of [[-W, W, -D - .3, -D], [-W - .3, -W, -D, D], [W, W + .3, -D, D], [-W, -1.2, D, D + .3], [1.2, W, D, D + .3], [WALL, WALL + .3, -D, GATE.z0], [WALL, WALL + .3, GATE.z1, D]])
    b.add(block(x0, x1, 0, H, z0, z1, { size: H, skip: 'y' }), wall, { line: true });
  for (const [x0, x1] of [[-1.5, -1.2], [1.2, 1.5]]) b.add(block(x0, x1, 0, H, D, D + 1.5, { size: H, skip: 'y' }), wall);
  b.add(block(-1.2, 1.2, 0, H, D + 1.4, D + 1.5, { size: 0, skip: 'xXyYZ' }), plain, { tint: '#ffe9a8', lit: false });
  b.add(block(-1.2, 1.2, -.2, 0, D, D + 1.4, { size: 2, skip: 'xXyzZ' }), tile, { tint: '#ffe9a8' });
  const plate = loft([[0, R], [.05, R], [.07, R - .06], [.07, 0]], 16);
  for (const [q, p] of Object.entries(PLATES)) b.add(plate, plain, { at: pose(p.x, 0, p.z), tint: q === FINAL ? '#f2c230' : '#e8d6b0', line: true });
  b.add(block(LEVER.x - .25, LEVER.x + .25, .3, 1, -D, -D + .12, { size: 0 }), plain, { tint: '#4a4058', line: true });
  b.add(block(HEAP.x - .7, HEAP.x + .7, 0, HEAP.y, HEAP.z - .5, HEAP.z + .5, { size: 0 }), plain, { tint: '#6b5434', line: true });
  scene.add(b.build());

  /* ---------- What moves: the gate, the lever, the box, a lamp ---------- */
  const thing = (tint, ...parts) => { const k = batch(([, ny]) => { const v = .8 + .2 * ny; return [v, v, v]; }), m = new THREE.Group(); for (const s of parts) k.add(s, plain, { tint, line: true }); m.add(k.build()); scene.add(m); return m; };
  const gate = thing('#32554e', ...[-.8, -.4, 0, .4, .8].map(z => block(-.05, .05, 0, GATE.h, z - .05, z + .05, { size: 0 })), block(-.07, .07, 1.9, 2.02, -1, 1, { size: 0 }), block(-.07, .07, .3, .42, -1, 1, { size: 0 }));
  const lever = thing('#d8321f', block(-.05, .05, 0, .5, -.05, .05, { size: 0 })), crate = thing('#c98a3c', block(-.24, .24, 0, .44, -.24, .24, { size: 0 })), lamp = thing('#ffc42b', block(-.16, .16, -.3, 0, -.16, .16, { size: 0 }));
  gate.position.set(WALL + .15, 0, 0); lever.position.set(LEVER.x, .62, LEVER.z); crate.position.set(BOX.x, 0, BOX.z); lamp.position.set(0, H, -2);

  const shut = box(WALL, WALL + .3, GATE.z0, GATE.z1, 0, H, { tag: 'gate', barrier: 'gate' });
  const world = {
    solids: [box(-W - 2, W + 2, -D - 2, -D, 0, 5), box(-W - 2, -W, -D, D, 0, 5), box(W, W + 2, -D, D, 0, 5), box(-W - 2, -1.2, D, D + 2, 0, 5), box(1.2, W + 2, D, D + 2, 0, 5), box(-1.2, 1.2, D + 1.4, D + 3, 0, 5),
      box(WALL, WALL + .3, -D, GATE.z0, 0, H), box(WALL, WALL + .3, GATE.z1, D, 0, H), box(HEAP.x - .7, HEAP.x + .7, HEAP.z - .5, HEAP.z + .5, 0, HEAP.y, { cam: false, surface: 'wood' })],
    surface: () => 'tile'
  };
  const lift = k => { gate.position.y = GATE.h * k; lever.rotation.x = .9 - 1.8 * k; };
  function open() { const i = world.solids.indexOf(shut); if (i >= 0) { world.solids.splice(i, 1); world.grid = null; } lift(1); }
  /* What the scene of the gate achieves is one memory, written once at its end. So there is no in-between to come back to. */
  if (mem.open) open(); else { world.solids.push(shut); lift(0); }

  /* ---------- Who is here ---------- */
  const porter = game.actor({ ...role('porter'), x: 2.9, z: 1.6, yaw: -Math.PI / 2, give: 0, bump: () => { bumps++; } });
  const caught = game.actor({ ...role('freshman'), x: 6.4, z: -.4, yaw: -Math.PI / 2 });
  const mouse = game.actor({ ...role('mouse'), x: -6.8, z: 4.4, yaw: Math.PI });
  let bumps = 0, laps = 0, trouble = null, cold = 0, on = null;
  porter.look('hero');
  if (mem.open) { caught.place(1.4, -2.6, 0); caught.pose('wave'); caught.look('hero'); } else { caught.pose('sit'); caught.seat(.3); }

  /* ---------- Words on things: the machine as an exam draws it, on the floor ---------- */
  const names = {};
  for (const [q, p] of Object.entries(PLATES)) names[q] = game.writing({ at: { x: p.x, y: .07, z: p.z }, face: 'up', w: 2 * R, h: 2 * R, text: null, draw: pen => {
    pen.ring(R, R, R - .1, { ink: '#fff' }); if (q === FINAL) pen.ring(R, R, R - .2, { ink: '#fff' });
    pen.text(q, R, R, { size: .62, ink: '#fff' });
  }, tint: INK });
  {
    const FLOOR = { x: -3.4, z: 1.6, w: 6.4, h: 4.4 }, plan = layout({ states: Object.entries(PLATES).map(([id, p]) => ({ id, name: id, x: p.x, y: p.z, loop: 180 })), alphabet: ['a', 'b'], r: R }), on = ([x, z]) => [x - FLOOR.x + FLOOR.w / 2, z - FLOOR.z + FLOOR.h / 2];
    game.writing({ at: { x: FLOOR.x, y: 0, z: FLOOR.z }, face: 'up', w: FLOOR.w, h: FLOOR.h, ink: '#ffe9a8', worn: .25, draw(pen) {
      for (const q in STEP) for (const [letter, to] of Object.entries(STEP[q])) {
        const l = plan.label(q, to, [letter]);
        pen.arrow(plan.route(q, to).pts.map(on), { line: .06, tip: .26 });
        pen.text(letter, ...on([l.x, l.y]), { size: .6 });
      }
      pen.line(plan.state('q_0').mark.pts.map(on), { line: .06 });
    } });
  }
  const sign = game.writing({ at: { x: -W, y: 1.5, z: 1.6 }, face: Math.PI / 2, w: 3.4, h: .9, ground: '#32554e', text: 'L = { wb : w ∈ {a,b}^* }' });
  /** colour: of the marks on that plate. */
  const mark = (q, colour = INK) => names[q].tint(colour);

  /* ---------- Words over the picture: only what somebody says, or what hangs over a thing ---------- */
  const signs = {
    small: game.label({ text: 'a^n b^n;', at: o => { o.x = mouse.x; o.y = mouse.y + .5; o.z = mouse.z; return o; }, look: 'speech', far: 9 }),
    heap: game.label({ text: String(mem.boxes ?? 0), at: { x: HEAP.x, y: HEAP.y + .9, z: HEAP.z }, look: 'plain' })
  };

  /* ---------- The machine: stand where the word has to be after this letter, and read it ---------- */
  let over = false;
  const standing = () => Object.keys(PLATES).find(q => Math.hypot(h.x - PLATES[q].x, h.z - PLATES[q].z) < R) ?? null;
  function begin() {
    if (on) return;
    over = false; on = { q: 'q_0', i: 0, view: word(WORD, { at: 0, name: 'Λέξη' }) };
    game.panel(row(on.view, button('Διάβασε γράμμα', read, { key: 'KeyR' }), button('Άσ’ το', end, { key: 'KeyX' })));
    game.frame({ yaw: Math.PI, pitch: .85, reach: 8, across: 8 }); mark('q_0', HOT); game.audio.layer('busy', 1);
  }
  function end() {
    if (!on) return;
    on = null; game.panel(null); game.frame(null); game.audio.layer('busy', null);
    mark('q_0'); mark('q_1');
  }
  function read() {
    if (over) return;
    const letter = WORD[on.i], right = STEP[on.q][letter], here = standing();
    if (!here) return game.say('Πάτα πρώτα σε μια κατάσταση.');
    if (here !== right) {
      /* The word is thrown out of the wrong state, and starts again. */
      mark(here, '#c22a16'); on.view.look('bad'); game.sound('wrong'); game.shake(.3); h.push(0, 2, -3);
      game.lost([SKILL], { spot: 'machine', sign: TRAP });
      trouble = game.stuck('machine');
      if (trouble) { game.note(trouble.skill); game.say({ who: porter, text: 'Το βέλος του a γυρίζει στο ίδιο σημείο. Μείνε εκεί που είσαι.' }); }
      over = true;   /* long enough to see where it went wrong */
      return void game.scene('refused', s => s.wait(.9), { free: true }).then(end);
    }
    mark(on.q); mark(here, HOT);
    game.sound('read-' + NOTE[letter], PLATES[here]); game.sound('plate', PLATES[here]);
    on.q = here; on.view.at(++on.i);
    if (on.i < WORD.length) return;
    over = true; mark(here, '#17803a'); on.view.look('good'); game.flash('#8dffb4');
    mem.words = (mem.words ?? 0) + 1; game.keep();
    game.won([SKILL], { spot: 'machine', hard: 2 });
    game.scene('accepted', async s => { await s.wait(.8); h.act('cheer'); await s.wait(.8); }, { free: true }).then(end);
  }

  /* ---------- The bench: the other pieces ---------- */
  function bench() {
    const t = tape('▷ab', { head: 1, state: 'q_0', name: 'Ταινία' }), s = stack(['Z'], { name: 'Στοίβα' });
    let i = 1;
    const b = button('Βήμα', () => {
      if (i > 2) { game.panel(null); game.frame(null); return; }
      s.push(t.cells[i]); t.write(i, '⊔').head(++i, `q_${i - 1}`);
      if (i > 2) { s.pop(); b.set('Τέλος'); t.look('good'); }
    }, { key: 'KeyT' });
    game.panel(row(t, s, b));
    game.frame({ from: { x: -1, y: 3.4, z: 2 }, at: { x: -5, y: .6, z: -3 }, across: 10 });
  }

  /* ---------- Scenes ---------- */
  const hello = () => game.scene('hello', async s => {
    await s.look(porter, { dist: 3.2, height: 1.5, side: .5 });
    await s.say(porter, 'Εδώ δοκιμάζονται όλα. Μην ακουμπήσεις τίποτα. Δηλαδή, ακούμπα τα όλα.');
    await s.look({ x: WALL, y: 1, z: 0 }, { dist: 5 });
    await s.say(null, 'Κάποια είναι πίσω από την πύλη.');
    await s.look(null);
  }, { once: true });

  const talk = () => game.scene('porter', async s => {
    await s.look(porter, { dist: 3, height: 1.4, side: .6 });
    s.pose(porter, 'point');
    const i = await s.ask(porter, 'Η γλώσσα {a^n b^n : n ≥ 0} περνάει από εδώ;', ['Περνάει.', 'Θέλει στοίβα.']);
    mem.answers = { ...mem.answers, [i]: true }; game.keep();
    if (i === 0) {
      s.pose(porter, 'angry'); game.sound('gate', porter); game.shake(.6); game.flash('#ffb0a0');
      h.push(-5, 3, 0); h.act('hurt');
      await s.wait(1.6);
      await s.say(porter, 'Δεν χωράει να μετρήσω ως το n.');
    } else {
      s.pose(porter, 'cheer');
      await s.walk(h, porter.x - 1.8, porter.z);
      s.pose(h, 'cheer'); await s.wait(.8);
      await s.say(porter, 'Σωστός. Η στοίβα θυμάται για μένα.');
    }
    s.pose(porter, 'idle');
  });

  const pull = () => game.scene('gate', async s => {
    game.sound('lever', LEVER);
    await s.look(null, { secs: 0 });
    s.look({ from: { x: -1.5, y: 2.4, z: 3.6 }, at: { x: WALL + 1, y: .9, z: 0 } }, { secs: .5 });
    game.sound('gate', { x: WALL, z: 0 });
    await s.wait(1, lift);
    open();
    caught.seat(null); caught.pose('idle');
    await s.walk(caught, WALL - .9, 0); await s.walk(caught, 1.4, -2.6, { run: true });
    caught.face(1.4, 5); caught.look('hero'); s.pose(caught, 'wave');
    await s.say(caught, 'Ψάχνω το αμφιθέατρο. Από τον Οκτώβριο.');
    /* All of it here, with no await in between: whoever closes the page before this finds the gate shut and the lever waiting. */
    mem.open = true; game.keep(); game.rescue('loop'); game.award('manuals');
  }, { once: true });

  /* ---------- What can be used ---------- */
  const spots = [
    { id: 'lever', ...LEVER, w: .5, d: .3, reach: 1.4, peck: true, verb: 'Ράμφισε', title: 'Μοχλός', when: () => !mem.open, do: pull },
    porter.spot({ do: talk }),
    caught.spot({ when: () => !!mem.open, do: () => game.say(['Ευχαριστώ.', 'Το αμφιθέατρο, λοιπόν, πού είναι;'], { who: caught }) }),
    { id: 'box', get x() { return crate.position.x; }, get z() { return crate.position.z; }, reach: 1.1, verb: 'Σήκωσε', title: 'Κουτί', when: () => !h.carrying, do() { h.carry(crate, { weight: .5 }); } },
    { id: 'heap', x: HEAP.x, z: HEAP.z, w: 1.4, d: 1, reach: 2.6, verb: () => h.carrying ? 'Πέτα' : 'Κοίτα', title: () => `Στοίβα (${mem.boxes ?? 0})`, async do() {
      if (!h.carrying) return game.say('Θέλει κουτιά.');
      await h.throw(HEAP);
      mem.boxes = (mem.boxes ?? 0) + 1; game.keep(); signs.heap.set(mem.boxes); signs.heap.look('good');
      crate.position.set(BOX.x, 0, BOX.z); crate.rotation.set(0, 0, 0);
    } },
    { id: 'machine', x: PLATES.q_0.x, z: PLATES.q_0.z, reach: 1.2, verb: 'Ξεκίνα', title: 'Αυτόματο', when: () => !on, do: begin },
    { id: 'bench', x: -W, z: -1, w: .4, d: 1, reach: 1.5, verb: 'Δοκίμασε', title: 'Πάγκος', when: () => !on, do: bench },
    { id: 'cold', x: 0, z: -D + .1, w: .6, d: .2, reach: 1.3, verb: 'Άνοιξε', title: 'Ψυγείο', do() { h.freeze(true); cold = 1.5; game.sound('open'); } },
    { id: 'gallery', x: W, z: 4, w: .3, d: 1, reach: 1.6, verb: 'Μπες', title: 'Φωτογραφία', do: () => game.travel('gallery') }
  ];

  /* Round and round while you do something else: a scene that leaves the player free. */
  const stroll = () => game.scene('stroll', async s => {
    for (const [x, z] of [[-6.8, 3.4], [-5.4, 4.4], [-6.8, 4.4]]) await s.walk(mouse, x, z, { run: true });
    laps++;
  }, { free: true });

  return {
    scene, world, spots, mood: 'inside',
    sounds: new URL('./sounds.js', import.meta.url),
    lightAt: x => x < WALL ? .8 : .25,
    /* From the gallery one comes in by its own door. */
    spawn: from => from === 'gallery' ? { x: 6.9, z: 3.2, yaw: -Math.PI / 2 } : { x: 0, z: 3.6, yaw: Math.PI },
    /* From wall to wall, so that nobody walks past it into the light. */
    exit: { x: 0, z: D + .8, w: 2.4, d: 1 },
    start(from) { mem.visits = (mem.visits ?? 0) + 1; game.keep(); this.from = from; hello().then(stroll); },
    /* Only what was done in this room and can be done again by playing: the counters. The gate stays open, because its scene plays once. */
    restart() { for (const key of ['words', 'answers', 'boxes']) delete mem[key]; game.keep(); signs.heap.set('0'); signs.heap.look('plain'); },
    /* Everything that was still counting ends here: whoever comes back begins anew. */
    stop() { end(); cold = 0; game.panel(null); game.frame(null); if (h.carrying) { h.carry(null); scene.add(crate); crate.position.set(BOX.x, 0, BOX.z); } },
    update(dt, time) {
      if (cold > 0 && (cold -= dt) <= 0) { h.freeze(false); h.speed = .5; h.act('sad', .5).then(() => { h.speed = 1; }); }
      const beat = game.audio.beat;
      lamp.position.y = H - (beat ? .12 * Math.abs(Math.sin(beat.at * Math.PI)) : 0);
      /* The goal comes from what is remembered, not from what has just happened: so it is right after a reload too. Asked every frame, it costs nothing. */
      game.goal(mem.open ? 'Πέρνα από την πύλη που άνοιξες' : 'Τράβα τον μοχλό δίπλα στην πύλη', mem.open ? THROUGH : PULL);
    },
    on: { land(e) { if (standing()) game.sound('plate', { x: h.x, z: h.z }); }, insist(e) { game.say({ who: porter, text: 'Κλειδωμένη. Κοίτα τον μοχλό.' }); }, key(code) { this.last = code; } },
    /* for tools/play/demo.mjs */
    probe: { h, porter, caught, mouse, crate, signs, names, sign, get bumps() { return bumps; }, get laps() { return laps; }, get trouble() { return trouble; }, get on() { return on; }, leave() { mouse.remove(); signs.small.remove(); } }
  };
}

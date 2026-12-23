/* A door with a face, standing in a wall of a place: the classroom has one, the lodge two. What it is made of comes from data.js, what it
   thinks from mind.js, what it says from lines.js, how it looks from look.js, and all of it is put together here.

   createDoor(game, DOORS.voula, { x, z, face, y = 0, world, on }) → {
                                x, z: where its axis meets the front of the wall, in a hole 1.2 wide and 2.6 high. face: the yaw it looks towards
                                world: { solids } of the place. The door puts its leaf there, and takes it out while it is open
     group  spots               for the scene and for the spots of the place
     mood                       the id of its mood. null: it fell into its gap, or it has no mind at all
     word                       what is on the slate
     standing                   'knock', 'latch' or null: is the player on the mat?
     stand(how = 'knock')       puts the player on the mat. 'latch': the two buttons of the latch instead of the knockers. at once: { now: true }
     leave()                    off the mat. The frame, the keys and the pointer are given back
     knock(letter, by)          one knock, whoever does it. by: 'word' when a word of the queue does: the pigeon does not peck
     ring(by)                   the bell. Every bell ends a word, and the next begins from the start
     open(now)  shut(now)       the leaf. open for good is game.shared[id].open
     hold(on)                   a word is knocking: the player has to wait
     refresh()                  its mind, its chain and its leaf again from what is remembered. While everything in a head is still to be built, nobody is in:
                                it only sounds like wood, and a bell leaves the word on the slate until crack() or wipe()
     whole                      nothing is missing in its mind      crack(on)   open by a hand      wipe()   the slate, without a bell
     invite(on)                 the flap stays open and glows, and «Μπες από τη θυρίδα» is there. Whoever stands on the mat steps in front of it
     ask()                      the two buttons of the latch are there until one is pressed: on.choose
     order(word)                a word lends its slip: the letters are on the slate in outline, and fill as they are knocked. null: gone
     set(word, mood)            how it is found: something on the slate, some mood
     say(text, o)               beside its face, over the bell. o: { secs, voice, soft: only if nothing else has just been said }
     quiet                      true: it does not answer by itself (somebody else is talking)
     to(x, y, z)                a point of the door (right, up, out of the wall) in the world
     update(dt, time)   stop()  stop: the player has left the place
   }
   on, all optional: stand(how)  leave()  knock(e)  ring(e)  after(e)  opened(e)  enter()  choose(open)
     e: { letter, from, to, word, fell, opens, chained, by, first }. ring comes with the bell, after when the slate has been wiped or the door has moved.
     Whatever returns true from knock, ring or stand has said something itself, so the door keeps quiet.

   Remembered in game.shared[id] (docs/places/opening.md, 11): open, rung, nothing (rung without a knock), longest (the longest word that opened it).

   WHAT IT ASKS OF look.js. createFace(door) → {
     group            origin on the floor, on the axis, in the plane of the wall. +z comes out of the wall, +x is to the right of whoever stands before it
     face(f)          the look of a mood: 'hurt', or the numbers of data.js. null: nobody is in (pencil, eyes that look at nothing)
     gap(on)          snow in both windows, no pupils
     knock(letter)    the ring of that letter jumps, the face jolts      bell()   the bell jumps, the eyes go up to it
     look(x, y, z)    a point, in the space of group, that the eyes follow
     talk(on)         the flap moves        flap(on)   it stays open and glows
     leaf(k)          0 shut, .12 as far as the chain lets it, 1 wide open (it swings into the wall)
     chain(on)        the chain is there    cap(on)    a nightcap lies over the bell       whole(on)   the newcomer gets his colours
     update(dt, time) }
   Where its parts are: PARTS, below. */
import * as THREE from 'three';
import { turned } from '../../../engine/physics.js';
import { createFace } from './look.js';
import { ORDER } from './data.js';
import { UI, reply } from './lines.js';
import { built, judge, machine, note, step } from './mind.js';
import { createNotice } from './notice.js';
import './door.css';

/** Where the parts of a door are: right, up, out of the wall. The mat is as far to the left as the pigeon has to stand for its body not to hide the a. */
export const PARTS = {
  w: 1.2, h: 2.6, deep: .12,
  a: [-.36, 1.12, .2], b: [.36, 1.12, .2], bell: [.85, 1.05, .2], mouth: [0, .85, .16], eyes: [0, 1.75, .12], slate: [0, 2.88, .12], caption: [0, 2.655, .14], says: [.95, 1.9, .1],
  mat: [-.8, 0, .87], camera: [.9, 1.7, 3.77]
};
const CHALK = 12, KEEP = .9, HINT = .35, WIPE = 1.15, AJAR = .12, BREATH = 2.6;   /* seconds, except the first: how many letters the slate holds */

const layer = Object.assign(document.createElement('div'), { className: 'door-ui' });   /* one for all the doors: nobody stands before two */
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18v2.4H3zM5 16.6a7 7 0 0 1 14 0zM11 6h2v3h-2zM9.6 4h4.8v2H9.6z" fill="currentColor"/></svg>';

export function createDoor(game, door, { x, z, face, y = 0, world, on = {} }) {
  const hero = game.hero, view = createFace(door), group = view.group, sin = Math.sin(face), cos = Math.cos(face);
  group.position.set(x, y, z); group.rotation.y = face;
  const to = (r, u, o) => ({ x: x + r * cos + o * sin, y: y + u, z: z - r * sin + o * cos }), part = name => to(...PARTS[name]);
  const at = part('eyes'), mat = part('mat'), solid = turned(x, z, PARTS.w, .24, face, y, y + PARTS.h, { tag: `door-${door.id}` });
  const known = () => (game.shared ?? game.mem)[door.id] ?? {};
  const keep = (key, value) => { const all = game.shared ?? game.mem; if (all[door.id]?.[key] === value) return; all[door.id] = { ...all[door.id], [key]: value }; game.keep(); };

  let m = machine(door), mood = door.start, gap = false, word = '', slip = null, chained = false, standing = null, invited = false, passing = false, held = false, capped = !!door.cap && !known().rung;
  let end = null, leaf = 0, goal = 0, passable = false, glide = null, since = 9, spoke = 9, bubble = 0, before = '', times = 0, struck = 0, tally = fresh(), timers = [];
  function fresh() { return { stood: 0, shut: 0, empty: 0, row: 0, swing: 0, turns: {} }; }

  const later = (secs, f) => timers.push({ secs, f });
  const sound = (name, o) => game.sound(name, { ...at, far: 6, ...o });
  const looks = id => door.moods.find(q => q.id === id);

  /* ---------- What can be read on it ---------- */
  /* Labels are written over the picture, walls included: they are for whoever stands on this side, in this room, with the camera on it too. */
  const front = p => (p.x - x) * sin + (p.z - z) * cos > 0, facing = far => front(hero) && Math.hypot(hero.x - x, hero.z - z) < far && front(game.view?.camera?.position ?? hero), seen = (point, far) => () => facing(far) ? point : null;
  const part3 = part('caption');   /* on a small screen the letters are big beside the door, and the name of the mood has to leave the slate alone */
  const slate = game.label({ text: '', at: seen(part('slate'), 10.4), look: 'slate', far: 16 }), low = to(0, 2.47, .14), mid = to(0, 2.57, .14), caption = game.label({ text: '', at: o => facing(7) ? innerHeight < 500 ? low : innerWidth < innerHeight ? mid : part3 : null, look: 'plain', far: 9 });
  let speaks = false;
  const beside = part('says'), wide = to(1.32, PARTS.says[1], PARTS.says[2]), away = to(2.1, 1.9, .1), ajar = to(-1, 2.2, .5);
  /* Whoever has just come out of it has it behind them: then it speaks where its leaf has swung to. */
  const speech = game.label({ text: '', at: () => !speaks || !facing(12) ? null : passable ? innerWidth > innerHeight ? ajar : low : !standing ? away : innerWidth > innerHeight ? wide : beside, look: 'speech', far: 12 });
  const bells = { get n() { return (game.shared ?? game.mem).bells ?? 0; }, add() { const all = game.shared ?? game.mem; all.bells = this.n + 1; game.keep(); } };
  const notice = createNotice(door, { bells });
  function chalk() {
    const shown = word.length > CHALK ? '…' + word.slice(-CHALK) : word || (end ? 'ε' : '');
    /* What a slip still asks for is in outline: door.css draws the line under a letter that way on a slate. */
    const rest = slip && !end && slip.startsWith(word) ? [...slip.slice(word.length)].map(c => c + '\u0332').join('') : '';
    slate.set(`w = ${shown}${rest}`);
    caption.set(end && !word && !end.wiped ? UI.empty : !m ? UI.mindless : gap ? UI.gap : looks(mood).name);
  }
  function show() { view.gap(gap); if (!gap) view.face(m ? looks(mood).face : null); chalk(); }

  /** Words of one door never cover each other: a remark waits until the last one has been there long enough to be read, or is not made. */
  function say(text, { secs, voice = door.voice, soft = false } = {}) {
    if (!text || soft && spoke < KEEP) return false;
    const n = text.split(/\s+/).length;
    speech.look(n === 1 ? 'speech bare' : 'speech'); speech.set(text); speaks = true; spoke = 0;
    bubble = Math.max(secs ?? 0, 2 + n * .5);
    game.audio.letter?.([...text].find(c => /\p{L}/u.test(c)) ?? 'α', voice);
    view.talk(true); later(Math.min(1.2, .18 * n), () => view.talk(false));
    return true;
  }
  const answer = e => { if (!api.quiet) say(reply(door, e, tally), { soft: e.type === 'knock' && !e.fell }); };

  /* ---------- Knocks and bells ---------- */
  function knock(letter, by) {
    if (!door.alphabet.includes(letter) || held && by !== 'word') return;
    if (end) finish();
    const from = gap || !m ? null : mood, lost = gap;
    word += letter; if (slip && !slip.startsWith(word)) slip = null;
    if (!m) sound(`${letter}-wood`);
    else {
      const next = gap ? null : step(m, mood, letter), key = `${mood} ${letter}`;
      times = key === before ? times + 1 : 0; before = key;
      if (next === null) sound('snow');
      else { const n = note(door, mood, letter, times); n ? sound(`${letter}-${n.note}`, { rate: 2 ** n.up }) : sound(`${letter}-stone`); }
      if (next === null) gap = true; else mood = next;
    }
    sound('chalk', { gain: .5 });
    view.knock(letter); show();
    if (by !== 'word') { const p = part(letter); hero.face(p.x, p.z); hero.act('peck'); }
    /* a, b, a, b, faster than one can think */
    tally.row++; tally.swing = since < .4 && word.length > 1 && word.at(-2) !== letter ? tally.swing + 1 : 0; since = 0;
    const e = { type: 'knock', letter, from, to: gap || !m ? null : mood, word, fell: gap && !lost, lost, by };
    if (capped && by !== 'word' && ++struck >= door.cap) { capped = false; view.cap(false); sound('word-out', { gain: .5 }); buttons(); }
    if (on.knock?.(e) !== true && by !== 'word') answer(e);
  }
  function ring(by) {
    if ((capped || held) && by !== 'word') return;
    if (end) finish();
    /* Nobody is in. The word waits for whoever holds the latch. */
    if (!m) { sound('bell'); view.bell(); caption.set(word ? UI.mindless : UI.empty); return; }
    const opens = !!m && !gap && m.finals.includes(mood);
    end = { t: 0, e: { type: 'ring', word, from: gap || !m ? null : mood, opens, chained: opens && chained, fell: gap, by, first: !known().rung }, told: false, wiped: false };
    sound(opens ? 'ring-yes' : 'ring-no'); view.bell(); chalk();
    if (by !== 'word') { const p = part('bell'); hero.face(p.x, p.z); hero.act('peck'); }
  }
  /** .35 s after the bell: the face has looked, and says what it is. */
  function tell() {
    const { e } = end;
    end.told = true;
    if (e.by !== 'word') { keep('rung', true); if (!e.word) { keep('nothing', true); if (ORDER.every(id => (game.shared ?? game.mem)[id]?.nothing)) game.award?.('nobody'); } }
    if (!e.opens) { tally.shut++; if (!e.word) tally.empty++; }
    if (e.opens && !e.chained && e.word.length > (known().longest ?? 0)) keep('longest', e.word.length);
    if (e.by !== 'word') { notice.ring(e); if (e.opens) sound('word-in', { delay: .15 }); view.sign('front'); }
    if (on.ring?.(e) !== true && e.by !== 'word') answer(e);
    if (e.chained) { goal = AJAR; sound('chain'); }
    else if (e.opens && e.by === 'word') goal = AJAR;
    else if (e.opens && e.by !== 'word') { keep('open', true); swing(true); passing = true; on.opened?.(e); leave(); }
  }
  /** The end of a word, sooner if somebody is already knocking the next one. */
  function finish(calmly) {
    if (!end.told) tell();
    const { e } = end;
    if (calmly) sound('wipe', { gain: .6 });
    end = null; word = ''; before = ''; times = 0; gap = false; mood = m ? m.start : door.start; tally.row = 0;
    if (goal === AJAR) goal = 0;
    show();
    on.after?.(e);
  }

  /** One breath takes as long as in look.js: out while the clouds rise, then in. */
  let breath = 0;
  function snore(dt) {
    const asleep = m && !gap && !end && [looks(mood).face.lids ?? 0].flat().every(l => l > .72);
    if (!asleep) { breath = 0; return; }
    const was = breath; breath += dt;
    if (!was) sound('snore-out', { far: 9 }); else if (was < BREATH / 2 && breath >= BREATH / 2) sound('snore-in', { far: 9 });
    if (breath >= BREATH) breath = 0;
  }

  /* ---------- The leaf ---------- */
  function swing(open, now) {
    goal = open ? 1 : 0;
    if (now) leaf = goal;
    if (open === passable) return;
    passable = open;
    const i = world.solids.indexOf(solid);
    if (open && i >= 0) world.solids.splice(i, 1); else if (!open && i < 0) world.solids.push(solid);
    world.grid = null;
  }

  /* ---------- On the mat ---------- */
  const press = (name, label, html, f) => { const b = document.createElement('button'); b.className = name; b.tabIndex = -1; b.ariaLabel = label; b.innerHTML = html; b.onpointerdown = e => { e.preventDefault(); f(); }; return b; };
  const back = press('back', UI.back, `<i></i><span>${UI.back}</span>`, () => leave());
  const knockers = door.alphabet.map(l => Object.assign(press('knock', `${UI.knock} ${l}`, `<b>${l}</b><kbd>${l.toUpperCase()}</kbd>`, () => knock(l)), { part: l }));
  const bell = Object.assign(press('bell', UI.bell, `${BELL}<kbd>Space</kbd>`, () => ring()), { part: 'bell' });
  const latches = [[false, UI.shut, 'A', 'a'], [true, UI.open, 'D', 'b']].map(([open, text, key, p]) => Object.assign(press(open ? 'yes' : 'no', text, `<b>${text}</b><kbd>${key}</kbd>`, () => choose(open)), { part: p }));
  let row = [], asking = false;
  function buttons() {
    if (!standing) return;
    row = standing === 'latch' ? latches : [...knockers, ...capped ? [] : [bell]];
    const box = document.createElement('div'); box.className = 'row'; box.append(...row);
    layer.dataset.how = standing; layer.replaceChildren(back, box);
    layer.classList.toggle('off', held || standing === 'latch' && !asking);
    for (const b of row) b.at = '';
  }
  function choose(open) { if (standing === 'latch' && asking) { asking = false; buttons(); on.choose?.(open); } }
  const p3 = new THREE.Vector3();
  /** With a mouse the buttons lie on the knockers themselves. With a finger they are a row at the bottom, and door.css places them. */
  function pin() {
    const cam = game.view.camera, w = innerWidth, h = innerHeight;
    for (const b of row) {
      const q = part(b.part); p3.set(q.x, q.y, q.z).project(cam);
      const now = `translate3d(${Math.round((p3.x + 1) / 2 * w)}px,${Math.round((1 - p3.y) / 2 * h)}px,0)`;
      if (now !== b.at) { b.at = now; b.style.setProperty('--at', now); }
    }
  }
  const keys = () => {
    const act = standing === 'latch'
      ? { KeyA: () => choose(false), ArrowLeft: () => choose(false), KeyD: () => choose(true), ArrowRight: () => choose(true) }
      : { KeyA: () => knock('a'), ArrowLeft: () => knock('a'), KeyB: () => knock('b'), KeyD: () => knock('b'), ArrowRight: () => knock('b'), Space: () => ring(), Enter: () => ring() };
    return { ...act, ArrowDown: () => leave(), KeyS: () => {} };
  };
  function stand(how = 'knock', { now = false } = {}) {
    if (standing) leave(true);
    standing = how; asking = false;
    if (!now) glide = { t: 0, x: hero.x, z: hero.z };
    else hero.place(mat.x, mat.z, face + Math.PI, y);
    hero.freeze('calm');
    game.frame({ from: part('camera'), at: to(0, 1.75, PARTS.deep), across: 2.4 }, now ? 0 : .4);
    game.panel(notice.element); notice.open(door.sign === 'back' && !known().rung);
    document.querySelector('#ui .hud').append(layer); document.getElementById('ui').toggleAttribute('data-door', true);
    buttons(); game.keys(keys());
    game.audio.layer('inside', .3, .5);
    if (known().open && how === 'knock') { swing(false); sound('close', { gain: .5 }); }
    const e = { type: 'stand', again: !!known().open, how };
    tally.stood++;
    if (on.stand?.(how) !== true) answer(e);
  }
  function leave(only, before) {
    if (!standing) return;
    standing = null; asking = false; row = [];
    glide = before ? { t: 0, x: hero.x, z: hero.z, to: to(-.1, 0, 1) } : null;
    layer.remove(); document.getElementById('ui').toggleAttribute('data-door', false);
    /* Behind the pigeon again, whatever way the picture looked before. */
    game.keys(null); game.frame({ yaw: face + Math.PI }); game.frame(null); game.panel(null); game.audio.layer('inside', null, 1);
    hero.freeze(false);
    if (known().open && !only) swing(true);
    on.leave?.();
  }

  const api = {
    id: door.id, door, group, quiet: false, part, to, notice,
    get mood() { return gap || !m ? null : mood; }, get word() { return word; }, get standing() { return standing; }, get busy() { return !!end; }, get isOpen() { return passable; }, get ajar() { return goal > 0 && goal < 1; },
    stand, leave, knock, ring, say,
    open(now) { swing(true, now); }, shut(now) { swing(false, now); },
    invite(yes = true) { if (yes && standing) leave(false, true); invited = yes; view.flap(yes); },
    crack(yes) { goal = yes ? AJAR : 0; if (yes) sound('chain'); },
    wipe() { if (word) sound('wipe', { gain: .6 }); end = null; word = ''; mood = m ? m.start : door.start; gap = false; show(); },
    /** Somebody else is knocking. The player waits, and the buttons are away meanwhile. */
    hold(yes) { held = yes; buttons(); },
    refresh,
    order(w) { slip = w; chalk(); },
    set(w, id) { word = w; mood = id; gap = false; end = null; show(); },
    /** The latch: now it is up to the player. */
    ask() { asking = true; buttons(); },
    get whole() { return !chained; },
    update(dt, time) {
      since += dt; spoke += dt;
      for (const t of timers.splice(0)) if ((t.secs -= dt) <= 0) t.f(); else timers.push(t);
      if (speaks && (bubble -= dt) <= 0 && !standing) speaks = false;   /* in front of it its last words stay until the next ones */
      if (end) { end.t += dt; if (!end.told && end.t >= HINT) tell(); if (end?.told && end.t >= (end.e.chained ? WIPE + .5 : WIPE)) finish(true); }
      if (leaf !== goal) { leaf += Math.sign(goal - leaf) * Math.min(Math.abs(goal - leaf), dt / (goal === 1 || leaf > .2 ? .55 : .3) * (goal === 1 || leaf > .2 ? 1 : .3)); view.leaf(leaf); }
      if (glide) { glide.t += dt / Math.max(.25, Math.hypot((glide.to ?? mat).x - glide.x, (glide.to ?? mat).z - glide.z) / 5); const k = Math.min(1, glide.t), s = k * k * (3 - 2 * k), q = glide.to ?? mat; hero.place(glide.x + (q.x - glide.x) * s, glide.z + (q.z - glide.z) * s, face + Math.PI, y); if (k === 1) glide = null; }
      if (standing) pin();
      const dx = hero.x - x, dz = hero.z - z;
      if (passing && Math.hypot(hero.x - mat.x, hero.z - mat.z) > 1.7) passing = false;
      notice.update(dt);
      snore(dt);
      view.look(dx * cos - dz * sin, hero.y + 1.3 - y, dx * sin + dz * cos);
      view.update(dt, time);
    },
    stop() { held = false; leave(); if (end) finish(); timers = []; speaks = false; tally = fresh(); }
  };
  const mid0 = to(-.2, 0, .6), sideways = Math.abs(sin) > .7, ground = { x: mid0.x, z: mid0.z, w: sideways ? .5 : 1.8, d: sideways ? 1.8 : .5 };
  api.spots = [
    /* The whole front of the door, not only the mat: stand() brings the pigeon there. */
    { id: door.id, ...ground, y, reach: 1.15, verb: UI.knock, title: door.of, when: () => !standing && !!m && !invited && !hero.carrying && !passing && front(hero), do: () => stand() },
    { id: `${door.id}-slot`, x: to(0, 0, .6).x, z: to(0, 0, .6).z, y, reach: 1.1, peck: true, verb: UI.enter, title: UI.slot, when: () => invited && !standing && !hero.carrying, do() { sound('slot'); view.flap(false); on.enter?.(); } }
  ];
  /** From what is remembered: another computer may have joined in, or the player has been inside. */
  function refresh() {
    if (door.free.length) m = built(door, known().built);
    chained = !!judge(door, m);
    /* A head with everything still to build is nobody's head: it neither knocks nor rings. */
    if (chained && door.free === 'all') m = null;
    mood = m ? m.start : door.start; gap = false; word = ''; end = null; capped = !!door.cap && !known().rung;
    view.chain(chained); view.cap(capped); view.whole(!chained); view.sign(door.sign === 'back' && !known().rung ? 'back' : 'front');
    swing(!!known().open && !standing, true); view.leaf(leaf);
    show();
  }
  world.solids.push(solid);
  refresh();
  return api;
}
